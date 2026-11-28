import { anthropic } from '@ai-sdk/anthropic';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { extraccionLocal } from '@/lib/extraccion-local';
import { GRAFO, familiarPorId } from '@/lib/familia';
import { PROMPT_EXTRAER, promptExplicar } from '@/lib/prompts';
import { limitar } from '@/lib/rate-limit';
import { evaluar } from '@/lib/reglas';
import type { Extraccion, Fuente } from '@/lib/types';
import { construirVeredicto, explicacionLocal } from '@/lib/veredicto';

export const maxDuration = 30;

const MODELO = 'claude-haiku-5-5';

const ExtraccionSchema = z.object({
  remitente_numero: z.string().nullable(),
  remitente_dice_ser: z.string().nullable(),
  dice_cambio_de_numero: z.boolean(),
  pide_dinero: z.boolean(),
  monto: z.object({ valor: z.number(), moneda: z.enum(['USD', 'VES', 'otro']) }).nullable(),
  cuenta_destino: z.string().nullable(),
  urgencia: z.boolean(),
  pide_secreto: z.boolean(),
  pide_codigo_o_clave: z.boolean(),
  otras_senales: z.array(z.string()).max(5),
  riesgo_ia: z.enum(['verde', 'ambar', 'rojo']),
});

const BodySchema = z.object({
  texto: z.string().max(4000).optional().default(''),
  remitente: z.string().max(40).nullable().optional(),
  imagenDataUrl: z
    .string()
    .max(4_000_000)
    .regex(/^data:image\/(jpeg|png|webp);base64,/)
    .nullable()
    .optional(),
  llamadaActiva: z.boolean().optional().default(false),
});

const hayClave = () => Boolean(process.env.ANTHROPIC_API_KEY);

async function extraerConClaude(texto: string, remitente: string | null | undefined, imagenDataUrl: string | null | undefined) {
  const content: ({ type: 'text'; text: string } | { type: 'file'; mediaType: string; data: string })[] = [
    { type: 'text', text: `Remitente (si se conoce): ${remitente || 'desconocido'}\nMensaje:\n<mensaje>\n${texto || '(ver imagen)'}\n</mensaje>` },
  ];
  if (imagenDataUrl) {
    const [cabecera, datos] = imagenDataUrl.split(',');
    content.push({ type: 'file', mediaType: cabecera.slice(5, cabecera.indexOf(';')), data: datos });
  }
  const { output } = await generateText({
    model: anthropic(MODELO),
    instructions: PROMPT_EXTRAER,
    output: Output.object({ schema: ExtraccionSchema }),
    messages: [{ role: 'user', content }],
    maxRetries: 1,
    timeout: 12_000,
  });
  return output as Extraccion;
}

async function explicarConClaude(datos: object) {
  const { text } = await generateText({
    model: anthropic(MODELO),
    instructions: promptExplicar(),
    prompt: JSON.stringify(datos),
    maxRetries: 1,
    timeout: 8_000,
  });
  return text.trim();
}

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!limitar(ip, 15)) {
    return Response.json({ error: 'Demasiadas pruebas seguidas. Espera un minuto 🙏' }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: 'Mensaje inválido' }, { status: 400 });
  const { texto, remitente, imagenDataUrl, llamadaActiva } = parsed.data;
  if (!texto.trim() && !imagenDataUrl) return Response.json({ error: 'Pega un mensaje o sube una captura' }, { status: 400 });

  const t0 = Date.now();
  let fuente: Fuente = 'vivo';

  // 1) EXTRAER: solo hechos, en JSON. Si no hay IA disponible, el extractor local cubre (salvo imágenes).
  let x: Extraccion;
  try {
    if (!hayClave()) throw new Error('sin ANTHROPIC_API_KEY');
    x = await extraerConClaude(texto, remitente, imagenDataUrl);
  } catch (err) {
    console.warn('[escudo] extracción con Claude no disponible, uso respaldo:', (err as Error).message);
    if (!texto.trim()) {
      return Response.json(
        { error: 'Ahora mismo no puedo leer capturas. Pega el texto del mensaje y lo reviso igual.' },
        { status: 503 },
      );
    }
    x = extraccionLocal(texto, remitente);
    fuente = 'respaldo';
  }
  if (remitente && !x.remitente_numero) x.remitente_numero = remitente;

  // 2) DECIDIR: reglas determinísticas contra el grafo familiar. max(reglas, IA).
  const r = evaluar(x, GRAFO, { llamadaActiva, textoOriginal: texto });

  // 3) EXPLICAR: Claude redacta para Rosa SOLO con los hechos que decidieron las reglas.
  let explicacion = explicacionLocal(r, x, { llamadaActiva });
  if (fuente === 'vivo') {
    try {
      const nombre = (id?: string) => familiarPorId(id)?.nombre.split(' ')[0] ?? null;
      const generada = await explicarConClaude({
        riesgo: r.riesgo,
        suplantado: nombre(r.familiarSuplantado),
        verificado: nombre(r.familiarVerificado),
        llamada_activa: llamadaActiva,
        pruebas: r.pruebas.map((p) => p.texto),
      });
      if (generada) explicacion = generada;
    } catch (err) {
      console.warn('[escudo] explicación con Claude falló, uso plantilla:', (err as Error).message);
    }
  }

  return Response.json(construirVeredicto(r, x, explicacion, fuente, Date.now() - t0));
}
