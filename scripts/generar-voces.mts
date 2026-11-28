/**
 * Pregraba con ElevenLabs las frases del guion de la demo y genera lib/voces-pregrabadas.ts.
 * Así la demo pública habla con voz de ElevenLabs sin gastar créditos en cada visita.
 *
 *   ELEVENLABS_API_KEY=... npm run voces       (o ponla en .env.local)
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { veredictoCacheado } from '../lib/escenarios';
import { GRAFO } from '../lib/familia';
import { FRASES, textoParaVoz } from '../lib/frases';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const KEY = process.env.ELEVENLABS_API_KEY;
const VOZ = process.env.ELEVENLABS_VOICE_ID || 'Bh4tkGuEEIADxUACafG5';
const MODELO = process.env.ELEVENLABS_MODEL_ID || 'eleven_v4';
const SOLO_LISTAR = process.argv.includes('--listar');
if (!KEY && !SOLO_LISTAR) {
  console.error('Falta ELEVENLABS_API_KEY (en el entorno o en .env.local).');
  process.exit(1);
}

const guardian = GRAFO.familiares.find((f) => f.id === GRAFO.reglasAceptadas.guardianId)!.nombre.split(' ')[0];

const frases: [string, string][] = [
  ['e1', veredictoCacheado('E1').explicacion],
  ['e1-llamada', veredictoCacheado('E1', { llamadaActiva: true }).explicacion],
  ['e2', veredictoCacheado('E2').explicacion],
  ['e3', veredictoCacheado('E3').explicacion],
  ['clave-fallo', FRASES.claveFallo(guardian)],
  ['pausa', FRASES.pausa(guardian)],
  ['bloqueado', FRASES.bloqueado(120, guardian)],
  ['intervencion', FRASES.intervencion()],
];

if (SOLO_LISTAR) {
  for (const [nombre, original] of frases) console.log(`${nombre} | ${textoParaVoz(original)}`);
  process.exit(0);
}

const dir = join('public', 'audio');
mkdirSync(dir, { recursive: true });
const mapa: Record<string, string> = {};

for (const [nombre, original] of frases) {
  const texto = textoParaVoz(original);
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOZ}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': KEY!, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: texto,
      model_id: MODELO,
      voice_settings: { stability: 0.55, similarity_boost: 0.8, style: 0.15, speed: 0.95 },
    }),
  });
  if (!r.ok) {
    console.error(`✗ ${nombre}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    process.exit(1);
  }
  const archivo = `${nombre}.mp3`;
  writeFileSync(join(dir, archivo), Buffer.from(await r.arrayBuffer()));
  mapa[texto] = `/audio/${archivo}`;
  console.log(`✓ ${archivo}  «${texto.slice(0, 60)}…»`);
}

writeFileSync(
  join('lib', 'voces-pregrabadas.ts'),
  `/**
 * Frases del guion pregrabadas con ElevenLabs (texto normalizado → archivo en /public/audio).
 * Generado por \`npm run voces\` (scripts/generar-voces.mts). No editar a mano.
 * Voz: ${VOZ} · modelo: ${MODELO}
 */
export const PREGRABADAS: Record<string, string> = ${JSON.stringify(mapa, null, 2)};
`,
);
console.log(`\nListo: ${frases.length} frases en public/audio y lib/voces-pregrabadas.ts`);
