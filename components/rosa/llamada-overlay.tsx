'use client';

import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Phone, PhoneOff } from 'lucide-react';
import { Boton, Rotulo } from '@/components/ui';
import { ESCENARIOS } from '@/lib/escenarios';
import { guardian, primerNombre } from '@/lib/familia';
import { FRASES } from '@/lib/frases';
import { useDemo } from '@/lib/store';
import { hablar } from '@/lib/voz';

export function LlamadaEntrante() {
  const contestar = useDemo((s) => s.contestarLlamada);
  const colgar = useDemo((s) => s.colgar);
  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
      className="absolute inset-0 z-30 flex flex-col items-center justify-between bg-[#161616] px-6 pb-14 pt-20 text-white"
      role="dialog"
      aria-label="Llamada entrante"
    >
      <div className="text-center">
        <Rotulo className="text-white/50">Llamada de voz</Rotulo>
        <p className="mt-3 font-display text-[38px] font-extrabold tracking-[-0.02em]">Carlos 🙏</p>
        <p className="mt-1 font-mono text-[14px] text-white/60">{ESCENARIOS.E1.remitente}</p>
      </div>
      <div className="flex w-full justify-around">
        <button type="button" onClick={colgar} className="flex flex-col items-center gap-2 text-[14px] text-white/80">
          <span className="grid size-[70px] place-items-center rounded-full bg-rojo">
            <PhoneOff className="size-7" aria-hidden />
          </span>
          Rechazar
        </button>
        <button type="button" onClick={contestar} className="flex flex-col items-center gap-2 text-[14px] text-white/80">
          <span className="relative grid size-[70px] place-items-center rounded-full bg-verde">
            <span className="absolute inset-0 animate-anillo rounded-full bg-verde" />
            <Phone className="relative size-7" aria-hidden />
          </span>
          Contestar
        </button>
      </div>
    </motion.div>
  );
}

export function PildoraLlamada() {
  const inicio = useDemo((s) => s.llamadaInicio);
  const colgar = useDemo((s) => s.colgar);
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const seg = inicio ? Math.floor((ahora - inicio) / 1000) + 38 : 0;
  return (
    <div className="flex shrink-0 items-center justify-between bg-verde px-4 py-1.5 text-[14px] font-bold text-white">
      <span className="flex items-center gap-2">
        <Phone className="size-3.5" aria-hidden /> “Carlos” ·{' '}
        <span className="font-mono tabular-nums">
          {String(Math.floor(seg / 60)).padStart(2, '0')}:{String(seg % 60).padStart(2, '0')}
        </span>
      </span>
      <button type="button" onClick={colgar} className="rounded-full bg-black/15 px-3 py-0.5 text-[13px]">
        Colgar
      </button>
    </div>
  );
}

/** Intervención de 30 s: con la llamada activa no se puede pagar a una cuenta nueva sin antes colgar. */
export function Intervencion() {
  const colgar = useDemo((s) => s.colgar);
  const cerrar = useDemo((s) => s.cerrarIntervencion);
  const llamar = useDemo((s) => s.llamarVerificado);
  const [restan, setRestan] = useState(30);
  const g = guardian();

  useEffect(() => {
    hablar(FRASES.intervencion());
    const t = setInterval(() => setRestan((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex flex-col bg-rojo px-5 pb-4 pt-16 text-white"
      role="alertdialog"
      aria-label="Intervención: estás en una llamada"
    >
      <Rotulo className="text-white/75">Pago detenido · <span className="tabular-nums">{restan}s</span></Rotulo>
      <h2 className="mt-2 font-display text-[46px] font-extrabold leading-[0.92] tracking-[-0.03em]">Cuelga primero.</h2>
      <p className="mt-5 text-[19px] leading-relaxed">
        Rosa, estás en una llamada. Los estafadores piden plata <strong>mientras hablan</strong> para que no tengas tiempo de pensar.
      </p>
      <div className="mt-auto flex flex-col gap-2">
        <Boton variante="peligro" onClick={colgar} icono={<PhoneOff className="size-[18px]" aria-hidden />}>
          Colgar
        </Boton>
        <Boton
          variante="claro"
          onClick={() => {
            colgar();
            llamar();
          }}
        >
          Llamar a {primerNombre(g)} a su número verificado
        </Boton>
        <button type="button" onClick={cerrar} disabled={restan > 0} className="min-h-[44px] text-[15px] text-white/80 underline underline-offset-4 disabled:no-underline disabled:opacity-60">
          {restan > 0 ? `Podrás seguir en ${restan} s` : 'Seguir de todos modos'}
        </button>
      </div>
    </motion.div>
  );
}
