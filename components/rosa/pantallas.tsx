'use client';

import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Check, Info, Loader2, ShieldCheck } from 'lucide-react';
import { LogoMark } from '@/components/logo';
import { Boton, Rotulo } from '@/components/ui';
import { GRAFO, guardian, primerNombre } from '@/lib/familia';
import { FRASES } from '@/lib/frases';
import { duenoDelNumero } from '@/lib/reglas';
import { useDemo } from '@/lib/store';
import { desbloquearVoz, hablar } from '@/lib/voz';

export function Inicio() {
  const mensaje = useDemo((s) => s.mensaje);
  const analizar = useDemo((s) => s.analizar);
  const abrirProbar = useDemo((s) => s.abrirProbar);
  const conocido = mensaje ? duenoDelNumero(mensaje.remitente, GRAFO) : undefined;

  return (
    <div className="flex min-h-full flex-1 flex-col">
      {mensaje ? (
        <>
          {/* Cabecera del chat */}
          <div className="flex items-center gap-3 border-b border-linea/70 px-4 py-2.5">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-[17px] font-bold ${
                conocido ? 'bg-tinta text-white' : 'bg-papel-2 text-tinta-2'
              }`}
              aria-hidden
            >
              {conocido ? conocido.nombre[0] : '?'}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[17px] font-bold">{mensaje.nombreChat}</p>
              <p className={`text-[13px] font-medium ${conocido ? 'text-verde' : 'text-ambar'}`}>
                {conocido ? `${conocido.nombre} · familia verificada` : 'No está en tus contactos'}
              </p>
            </div>
          </div>

          {/* Conversación */}
          <div className="fondo-chat flex flex-1 flex-col gap-3 px-3 py-4">
            <span className="mx-auto rounded-md bg-white/80 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wide text-tinta-2">Hoy</span>
            {!conocido && (
              <p className="mx-auto flex max-w-[92%] items-start gap-1.5 rounded-lg bg-[#fff6dc] px-3 py-2 text-[13px] leading-snug text-[#6b5313]">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Este número te escribe por primera vez.
              </p>
            )}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
              className="relative max-w-[90%] rounded-[14px] rounded-tl-[4px] bg-white px-3.5 pb-2 pt-2.5 shadow-[0_1px_0_rgb(0_0_0/0.08)]"
            >
              {mensaje.imagenDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mensaje.imagenDataUrl} alt="Captura enviada" className="mb-2 max-h-40 rounded-lg object-cover" />
              )}
              <p className="text-[17.5px] leading-[1.45]">{mensaje.texto}</p>
              <p className="mt-1 text-right font-mono text-[10.5px] text-tinta-3">{mensaje.hora}</p>
            </motion.div>
          </div>
        </>
      ) : (
        <div className="fondo-chat flex flex-1 items-center justify-center p-6 text-center text-tinta-2">No tienes mensajes nuevos.</div>
      )}

      <div className="sticky bottom-0 flex flex-col gap-1.5 border-t border-linea/70 bg-white px-4 pb-3 pt-3">
        {mensaje && (
          <button
            type="button"
            onClick={() => {
              desbloquearVoz();
              void analizar();
            }}
            className="group flex min-h-[68px] w-full items-center gap-3 rounded-[16px] bg-tinta px-4 text-left text-white transition active:scale-[0.985]"
          >
            <LogoMark className="size-9 shrink-0" invertida />
            <span className="flex-1">
              <span className="block font-display text-[24px] font-extrabold leading-none tracking-[-0.01em]">¿Eres tú?</span>
              <span className="mt-1 block text-[13.5px] text-white/65">Revisa si de verdad es tu familia</span>
            </span>
            <span className="relative grid size-3 place-items-center" aria-hidden>
              <span className="absolute size-3 animate-anillo rounded-full bg-cobalto" />
              <span className="size-2.5 rounded-full bg-cobalto" />
            </span>
          </button>
        )}
        <Boton variante="texto" onClick={abrirProbar}>
          Revisar otro mensaje
        </Boton>
      </div>
    </div>
  );
}

const PASOS = [
  { rotulo: 'Número', texto: '¿Es el número de tu familia?' },
  { rotulo: 'Envíos', texto: '¿Te han mandado plata antes?' },
  { rotulo: 'Cuenta', texto: '¿Es una de tus cuentas de siempre?' },
];

export function Analizando() {
  const [paso, setPaso] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setPaso((p) => Math.min(PASOS.length, p + 1)), 320);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-1 flex-col justify-center gap-7 px-6 pb-10" role="status" aria-live="polite">
      <div>
        <Rotulo className="text-tinta-3">Kinproof</Rotulo>
        <p className="mt-2 font-display text-[32px] font-extrabold leading-[1.02] tracking-[-0.02em]">Revisando con tu familia…</p>
      </div>
      <ol className="divide-y divide-linea/70 border-y border-linea/70">
        {PASOS.map((p, i) => {
          const hecho = i < paso;
          return (
            <li key={p.rotulo} className="flex items-center gap-3 py-3.5">
              <span className={`grid size-7 shrink-0 place-items-center rounded-full ${hecho ? 'bg-tinta text-white' : 'bg-papel-2 text-tinta-3'}`}>
                {hecho ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <Loader2 className="size-4 animate-spin" aria-hidden />}
              </span>
              <span className="flex-1">
                <Rotulo className="text-tinta-3">{p.rotulo}</Rotulo>
                <span className={`block text-[17px] ${hecho ? 'text-tinta' : 'text-tinta-3'}`}>{p.texto}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Bloqueado() {
  const pausa = useDemo((s) => s.pausa);
  const volver = useDemo((s) => s.volverInicio);
  const monto = pausa?.montoUSD ?? 0;
  useEffect(() => {
    hablar(FRASES.bloqueado(monto, primerNombre(guardian())));
  }, [monto]);
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center bg-verde px-6 py-8 text-white">
        <motion.span
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 14 }}
          className="grid size-16 place-items-center rounded-2xl bg-white text-verde"
        >
          <ShieldCheck className="size-9" strokeWidth={2.2} aria-hidden />
        </motion.span>
        <Rotulo className="mt-6 text-white/70">Pago bloqueado</Rotulo>
        <h2 className="mt-1 font-display text-[44px] font-extrabold leading-[0.95] tracking-[-0.03em]">Protegiste US${monto}</h2>
        <p className="mt-4 text-[18px] leading-relaxed text-white/90">
          Casi <strong>2 meses de remesa</strong>. Carlos confirmó desde su teléfono que no era él. La plata nunca salió de tu cuenta.
        </p>
      </div>
      <div className="p-4">
        <Boton onClick={volver}>Volver al inicio</Boton>
      </div>
    </div>
  );
}

export function Pagado() {
  const v = useDemo((s) => s.veredicto);
  const pausa = useDemo((s) => s.pausa);
  const volver = useDemo((s) => s.volverInicio);
  const monto = pausa?.montoUSD ?? v?.montoUSD ?? 0;
  const destino = v?.extraccion.cuenta_destino ?? 'la cuenta';
  const seguro = v?.riesgo === 'verde';
  return (
    <div className="flex flex-1 flex-col justify-between">
      <div className="px-6 pt-10">
        <span className={`grid size-14 place-items-center rounded-2xl ${seguro ? 'bg-verde text-white' : 'bg-papel-2 text-tinta'}`}>
          <Check className="size-8" strokeWidth={2.6} aria-hidden />
        </span>
        <Rotulo className="mt-6 text-tinta-3">Pago móvil</Rotulo>
        <h2 className="mt-1 font-display text-[40px] font-extrabold leading-none tracking-[-0.02em]">Pago enviado</h2>
        <dl className="mt-6 divide-y divide-linea/70 border-y border-linea/70 text-[17px]">
          <div className="flex justify-between py-3">
            <dt className="text-tinta-2">Monto</dt>
            <dd className="font-bold tabular-nums">US${monto}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-tinta-2">Para</dt>
            <dd className="text-right font-bold">{destino}</dd>
          </div>
        </dl>
        {!seguro && <p className="mt-4 text-[16px] text-tinta-2">Fue tu decisión. Si algo no te cuadra, llama a Carlos a su número de siempre.</p>}
      </div>
      <div className="p-4">
        <Boton onClick={volver}>Listo</Boton>
      </div>
    </div>
  );
}
