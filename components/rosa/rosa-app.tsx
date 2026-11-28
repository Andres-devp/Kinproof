'use client';

import { AnimatePresence, motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { useDemo } from '@/lib/store';
import { ClaveFamiliar } from './clave-familiar';
import { Intervencion, LlamadaEntrante, PildoraLlamada } from './llamada-overlay';
import { PausaCuidado } from './pausa-cuidado';
import { Analizando, Bloqueado, Inicio, Pagado } from './pantallas';
import { SubirCaptura } from './subir-captura';
import { VeredictoCard } from './veredicto-card';

const fmt = (n: number) => n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function RosaApp() {
  const pantalla = useDemo((s) => s.pantallaRosa);
  const saldo = useDemo((s) => s.saldoRosaUSD);
  const protegido = useDemo((s) => s.protegidoUSD);
  const llamada = useDemo((s) => s.llamada);
  const intervencion = useDemo((s) => s.intervencion);
  const sinCabecera = pantalla === 'veredicto';

  return (
    <div className="flex h-full flex-col bg-white text-[18px] leading-snug">
      {!sinCabecera && (
        <header className="flex shrink-0 items-end justify-between border-b border-linea/70 px-5 pb-3 pt-1">
          <div>
            <p className="text-[15px] text-tinta-2">Hola, Rosa</p>
            <p className="whitespace-nowrap font-display text-[30px] font-extrabold leading-none tracking-[-0.02em] tabular-nums">
              <span className="mr-1 text-[18px] font-bold text-tinta-3">US$</span>
              {fmt(saldo)}
            </p>
          </div>
          <AnimatePresence>
            {protegido > 0 && (
              <motion.span
                initial={{ y: 6, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="flex shrink-0 items-center gap-1 rounded-full bg-verde-claro px-2.5 py-1 text-[14px] font-bold text-verde"
                aria-label={`US$${protegido} protegidos`}
              >
                <ShieldCheck className="size-4" aria-hidden />
                US${protegido}
              </motion.span>
            )}
          </AnimatePresence>
        </header>
      )}

      {llamada === 'activa' && <PildoraLlamada />}

      <main className="relative min-h-0 flex-1 overflow-y-auto no-scrollbar">
        <AnimatePresence mode="wait">
          <motion.div
            key={pantalla}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="flex min-h-full flex-col"
          >
            {pantalla === 'inicio' && <Inicio />}
            {pantalla === 'analizando' && <Analizando />}
            {pantalla === 'veredicto' && <VeredictoCard />}
            {pantalla === 'clave' && <ClaveFamiliar />}
            {pantalla === 'pausa' && <PausaCuidado />}
            {pantalla === 'bloqueado' && <Bloqueado />}
            {pantalla === 'pagado' && <Pagado />}
            {pantalla === 'probar' && <SubirCaptura />}
          </motion.div>
        </AnimatePresence>
      </main>

      <AnimatePresence>{llamada === 'entrante' && <LlamadaEntrante />}</AnimatePresence>
      <AnimatePresence>{intervencion && <Intervencion />}</AnimatePresence>
    </div>
  );
}
