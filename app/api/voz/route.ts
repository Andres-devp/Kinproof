import { z } from 'zod';
import { textoParaVoz } from '@/lib/frases';
import { limitar } from '@/lib/rate-limit';

/**
 * Texto → voz con ElevenLabs. La API key vive solo en el servidor (ELEVENLABS_API_KEY).
 * Si no hay key o ElevenLabs falla, responde 503 y el cliente cae a la voz del navegador.
 */
export const maxDuration = 20;

/** "Lucy": español latino, cálida y natural (la misma de las frases pregrabadas). Se cambia con ELEVENLABS_VOICE_ID. */
const VOZ_POR_DEFECTO = 'Bh4tkGuEEIADxUACafG5';
const MODELO_POR_DEFECTO = 'eleven_flash_v2_5';

const Body = z.object({ texto: z.string().min(1).max(500) });

// Caché en memoria por instancia: la misma frase no se paga dos veces.
const cache = new Map<string, ArrayBuffer>();
const MAX_CACHE = 60;

const respuestaAudio = (buf: ArrayBuffer, origen: string) =>
  new Response(buf, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Cache-Control': 'public, max-age=86400, immutable',
      'X-Kinproof-Voz': origen,
    },
  });

export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return Response.json({ error: 'Voz de ElevenLabs no configurada' }, { status: 503 });

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: 'Texto inválido' }, { status: 400 });
  const texto = textoParaVoz(parsed.data.texto);

  const enCache = cache.get(texto);
  if (enCache) return respuestaAudio(enCache, 'cache');

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (!limitar(`voz:${ip}`, 20)) return Response.json({ error: 'Demasiadas solicitudes de voz' }, { status: 429 });

  const voz = process.env.ELEVENLABS_VOICE_ID || VOZ_POR_DEFECTO;
  const modelo = process.env.ELEVENLABS_MODEL_ID || MODELO_POR_DEFECTO;
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({
        text: texto,
        model_id: modelo,
        ...(modelo.includes('multilingual_v2') ? {} : { language_code: 'es' }),
        voice_settings: { stability: 0.55, similarity_boost: 0.8, style: 0.15, speed: 0.95 },
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!r.ok) {
      console.warn('[voz] ElevenLabs respondió', r.status, (await r.text()).slice(0, 200));
      return Response.json({ error: 'ElevenLabs no respondió' }, { status: 503 });
    }
    const buf = await r.arrayBuffer();
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value!);
    cache.set(texto, buf);
    return respuestaAudio(buf, 'elevenlabs');
  } catch (err) {
    console.warn('[voz] error llamando a ElevenLabs:', (err as Error).message);
    return Response.json({ error: 'ElevenLabs no disponible' }, { status: 503 });
  }
}
