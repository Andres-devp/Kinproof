'use client';

import { textoParaVoz } from './frases';
import { PREGRABADAS } from './voces-pregrabadas';

/**
 * Voz de Kinproof, en este orden:
 *  1. mp3 pregrabado con ElevenLabs (frases del guion, sin costo ni latencia),
 *  2. ElevenLabs en vivo vía /api/voz (cualquier otra frase, p. ej. "Prueba el tuyo"),
 *  3. speechSynthesis del navegador como último respaldo.
 */
const PREFERENCIA = ['es-VE', 'es-US', 'es-MX', 'es-419', 'es-CO', 'es-AR', 'es-ES'];

let vozNavegador: SpeechSynthesisVoice | null = null;
let silenciado = false;
let sinElevenLabs = false; // si /api/voz dice 503, no lo volvemos a intentar
let turno = 0;
let reproductor: HTMLAudioElement | null = null;
const cacheAudio = new Map<string, string>(); // texto → blob URL

/** WAV silencioso de 0,05 s generado en el cliente (sirve para "desbloquear" el audio en iOS). */
function silencioWav(): string {
  const muestras = 400;
  const buf = new ArrayBuffer(44 + muestras * 2);
  const v = new DataView(buf);
  const txt = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, 'RIFF'); v.setUint32(4, 36 + muestras * 2, true); txt(8, 'WAVE'); txt(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  txt(36, 'data'); v.setUint32(40, muestras * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
let silencio: string | null = null;

function elegirVozNavegador(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voces = window.speechSynthesis.getVoices();
  if (!voces.length) return null;
  for (const lang of PREFERENCIA) {
    const v = voces.find((x) => x.lang.replace('_', '-').toLowerCase() === lang.toLowerCase());
    if (v) return v;
  }
  return voces.find((v) => v.lang.toLowerCase().startsWith('es')) ?? null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  vozNavegador = elegirVozNavegador();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    vozNavegador = elegirVozNavegador();
  });
}

function obtenerReproductor() {
  reproductor ??= new Audio();
  return reproductor;
}

/** iOS/Safari: el audio debe arrancar dentro de un gesto. Llamar en el onClick de "¿Eres tú?". */
export function desbloquearVoz() {
  if (typeof window === 'undefined') return;
  const a = obtenerReproductor();
  silencio ??= silencioWav();
  a.src = silencio;
  a.play().catch(() => {});
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  }
}

async function audioElevenLabs(texto: string): Promise<string | null> {
  if (PREGRABADAS[texto]) return PREGRABADAS[texto];
  if (cacheAudio.has(texto)) return cacheAudio.get(texto)!;
  if (sinElevenLabs) return null;
  try {
    const r = await fetch('/api/voz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto }),
      signal: AbortSignal.timeout(7000),
    });
    if (r.status === 503) sinElevenLabs = true;
    if (!r.ok) return null;
    const url = URL.createObjectURL(await r.blob());
    cacheAudio.set(texto, url);
    return url;
  } catch {
    return null;
  }
}

function hablarConNavegador(texto: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(texto);
  vozNavegador ??= elegirVozNavegador();
  if (vozNavegador) u.voice = vozNavegador;
  u.lang = vozNavegador?.lang ?? 'es-US';
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

export async function hablar(textoOriginal: string) {
  if (silenciado || typeof window === 'undefined') return;
  callar();
  const mio = ++turno;
  const texto = textoParaVoz(textoOriginal);
  const src = await audioElevenLabs(texto);
  if (mio !== turno || silenciado) return; // llegó otra frase mientras cargaba
  if (src) {
    const a = obtenerReproductor();
    a.src = src;
    try {
      await a.play();
      return;
    } catch {
      /* autoplay bloqueado: caemos a la voz del navegador */
    }
  }
  hablarConNavegador(texto);
}

export function callar() {
  if (typeof window === 'undefined') return;
  reproductor?.pause();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

export function setSilencio(v: boolean) {
  silenciado = v;
  if (v) {
    turno++;
    callar();
  }
}
