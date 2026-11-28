import snapshot from '@/data/tasas-snapshot.json';

/**
 * Proxy de tasas públicas con caché en memoria de 60 s y snapshot de respaldo.
 * Solo alimenta el badge de ahorro de Carlos (CLP → USDT). No exponemos brechas cambiarias.
 * (CriptoYa limita las peticiones: la caché evita que cada visita le pegue a su API.)
 */
const TTL_MS = 60_000;
let cache: { usdtClp: number; ts: number } | null = null;

async function cotizacionUsdtClp(): Promise<number> {
  const r = await fetch('https://criptoya.com/api/usdt/clp/100', { cache: 'no-store', signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error(`criptoya → ${r.status}`);
  const clp = await r.json();
  const candidatos = ['binancep2p', 'buda', 'bybitp2p', 'okexp2p']
    .map((k) => clp?.[k]?.totalAsk ?? clp?.[k]?.ask)
    .filter((v): v is number => typeof v === 'number' && v > 0);
  if (!candidatos.length) throw new Error('sin cotizaciones');
  return Math.round(candidatos[0] * 100) / 100;
}

export async function GET() {
  if (cache && Date.now() - cache.ts < TTL_MS) {
    return Response.json({ ...cache, fuente: 'vivo' });
  }
  try {
    cache = { usdtClp: await cotizacionUsdtClp(), ts: Date.now() };
    return Response.json({ ...cache, fuente: 'vivo' });
  } catch {
    if (cache) return Response.json({ ...cache, fuente: 'vivo' });
    return Response.json({ usdtClp: snapshot.usdtClp, fuente: 'respaldo', ts: snapshot.ts });
  }
}
