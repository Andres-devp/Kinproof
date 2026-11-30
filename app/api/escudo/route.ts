import { generateText, Output } from 'ai';
import { z } from 'zod';
import { extraccionLocal } from '@/lib/extraccion-local';
import { GRAFO, familiarPorId } from '@/lib/familia';
import { extraerJSON, type IAConfigurada, iaConfigurada } from '@/lib/ia';
import { FORMATO_JSON, PROMPT_EXTRAER, promptExplicar } from '@/lib/prompts';
import { limitar } from '@/lib/rate-limit';
import { evaluar } from '@/lib/reglas';
import type { Extraccion, Fuente } from '@/lib/types';
import { construirVeredicto, explicacionLocal } from '@/lib/veredicto';

export const maxDuration = 30;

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
  /** Señal de la billetera (demo E5): la cuenta de este familiar se abrió en un celular nuevo. */
  dispositivoNuevoDe: z.enum(['carlos', 'ana', 'luis']).optional(),
});

/** Mensaje útil para los logs (los errores de API a veces vienen con message vacío). */
function detalleError(err: unknown): string {
  const e = err as { message?: string; statusCode?: number; responseBody?: string };
  return [e.statusCode, e.message, e.responseBody?.slice(0, 300)].filter(Boolean).join(' · ') || String(err);
}

type Parte = { type: 'text'; text: string } | { type: 'file'; mediaType: string; data: string };

/** Ordena la respuesta de un modelo sin salida estructurada antes de validarla con Zod. */
function normalizar(obj: unknown): unknown {
  if (!obj || typeof obj !== 'object') return obj;
  const o = { ...(obj as Record<string, unknown>) };
  for (const k of ['remitente_numero', 'remitente_dice_ser', 'monto', 'cuenta_destino']) if (o[k] === undefined || o[k] === '') o[k] = null;
  if (!Array.isArray(o.otras_senales)) o.otras_senales = [];
  o.otras_senales = (o.otras_senales as unknown[]).map(String).slice(0, 5);
  if (typeof o.riesgo_ia === 'string') o.riesgo_ia = o.riesgo_ia.toLowerCase().replace('á', 'a');
  if (o.monto && typeof o.monto === 'object') {
    const m = o.monto as Record<string, unknown>;
    m.valor = Number(m.valor);
    if (!['USD', 'VES', 'otro'].includes(String(m.moneda))) m.moneda = 'otro';
    if (!Number.isFinite(m.valor)) o.monto = null;
  }
  return o;
}

async function extraerConIA(ia: IAConfigurada, texto: string, remitente: string | null | undefined, imagenDataUrl: string | null | undefined) {
  const mensaje = `Remitente (si se conoce): ${remitente || 'desconocido'}\nMensaje:\n<mensaje>\n${texto || '(ver imagen)'}\n</mensaje>`;
  const imagen: Parte[] = [];
  if (imagenDataUrl) {
    const [cabecera, datos] = imagenDataUrl.split(',');
    imagen.push({ type: 'file', mediaType: cabecera.slice(5, cabecera.indexOf(';')), data: datos });
  }

  if (ia.salidaEstructurada) {
    const { output } = await generateText({
      model: ia.modelo,
      instructions: PROMPT_EXTRAER,
      output: Output.object({ schema: ExtraccionSchema }),
      messages: [{ role: 'user', content: [{ type: 'text', text: mensaje }, ...imagen] }],
      maxRetries: 1,
      timeout: 15_000,
    });
    return output as Extraccion;
  }

  // Modelos sin salida estructurada (p. ej. NVIDIA NIM): todo va en el mensaje del usuario
  // (algunos modelos de visión no aceptan system + imagen) y validamos el JSON con Zod.
  const { text } = await generateText({
    model: ia.modelo,
    messages: [{ role: 'user', content: [{ type: 'text', text: `${PROMPT_EXTRAER}\n\n${FORMATO_JSON}\n\n${mensaje}` }, ...imagen] }],
    temperature: 0,
    providerOptions: ia.opciones as never,
    maxRetries: 1,
    timeout: 15_000,
  });
  return ExtraccionSchema.parse(normalizar(extraerJSON(text))) as Extraccion;
}

async function explicarConIA(ia: IAConfigurada, datos: object) {
  const { text } = await generateText({
    model: ia.modelo,
    messages: [{ role: 'user', content: `${promptExplicar()}\n\nJSON del veredicto:\n${JSON.stringify(datos)}` }],
    temperature: 0.4,
    providerOptions: ia.opciones as never,
    maxRetries: 1,
    timeout: 10_000,
  });
  return text.trim().replace(/^["“]|["”]$/g, '');
}

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!limitar(ip, 15)) {
    return Response.json({ error: 'Demasiadas pruebas seguidas. Espera un minuto 🙏' }, { status: 429 });
  }

  const parsed = BodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: 'Mensaje inválido' }, { status: 400 });
  const { texto, remitente, imagenDataUrl, llamadaActiva, dispositivoNuevoDe } = parsed.data;
  if (!texto.trim() && !imagenDataUrl) return Response.json({ error: 'Pega un mensaje o sube una captura' }, { status: 400 });

  const t0 = Date.now();
  const ia = iaConfigurada();
  let fuente: Fuente = 'vivo';

  // 1) EXTRAER: solo hechos, en JSON. Si no hay IA disponible, el extractor local cubre (salvo imágenes).
  let x: Extraccion;
  try {
    if (!ia) throw new Error('sin proveedor de IA configurado');
    x = await extraerConIA(ia, texto, remitente, imagenDataUrl);
  } catch (err) {
    console.warn('[escudo] extracción con IA no disponible, uso respaldo:', detalleError(err));
    if (!texto.trim()) {
      return Response.json({ error: 'Ahora mismo no puedo leer capturas. Pega el texto del mensaje y lo reviso igual.' }, { status: 503 });
    }
    x = extraccionLocal(texto, remitente);
    fuente = 'respaldo';
  }
  if (remitente && !x.remitente_numero) x.remitente_numero = remitente;

  // 2) DECIDIR: reglas determinísticas contra el grafo familiar. max(reglas, IA).
  const r = evaluar(x, GRAFO, { llamadaActiva, textoOriginal: texto, dispositivoNuevoDe });

  // 3) EXPLICAR: la IA redacta para Rosa SOLO con los hechos que decidieron las reglas.
  let explicacion = explicacionLocal(r, x, { llamadaActiva, dispositivoNuevo: Boolean(dispositivoNuevoDe) });
  if (fuente === 'vivo' && ia) {
    try {
      const nombre = (id?: string) => familiarPorId(id)?.nombre.split(' ')[0] ?? null;
      const generada = await explicarConIA(ia, {
        riesgo: r.riesgo,
        suplantado: nombre(r.familiarSuplantado),
        verificado: nombre(r.familiarVerificado),
        llamada_activa: llamadaActiva,
        pruebas: r.pruebas.map((p) => p.texto),
      });
      if (generada && generada.length < 400) explicacion = generada;
    } catch (err) {
      console.warn('[escudo] explicación con IA falló, uso plantilla:', detalleError(err));
    }
  }

  return Response.json({
    ...construirVeredicto(r, x, explicacion, fuente, Date.now() - t0),
    modelo: fuente === 'vivo' && ia ? `${ia.nombreProveedor} · ${ia.etiqueta}` : undefined,
  });
}
