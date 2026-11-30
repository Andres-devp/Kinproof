'use client';

import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, ShieldCheck, Wallet } from 'lucide-react';
import { useDemo } from '@/lib/store';
import { ClaveFamiliar } from './clave-familiar';
import { Intervencion, LlamadaEntrante, PildoraLlamada } from './llamada-overlay';
import { PausaCuidado } from './pausa-cuidado';
import { LlamadaFamiliarRosa } from '@/components/llamada-familiar';
import { MensajesApp } from './mensajes-app';
import { Analizando, Bloqueado, Enviar, Inicio, Pagado, Revision } from './pantallas';
import { SubirCaptura } from './subir-captura';
import { VeredictoCard } from './veredicto-card';

const fmt = (n: number) => n.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function RosaApp() {
  const pantalla = useDemo((s) => s.pantallaRosa);
  const saldo = useDemo((s) => s.saldoRosaUSD);
  const protegido = useDemo((s) => s.protegidoUSD);
  const llamada = useDemo((s) => s.llamada);
  const intervencion = useDemo((s) => s.intervencion);
  const app = useDemo((s) => s.appRosa);
  const llamadaFamiliar = useDemo((s) => s.llamadaFamiliar);
  const sinCabecera = pantalla !== 'inicio';

  return (
    <div className="flex h-full flex-col bg-white text-[18px] leading-snug">
      {llamada === 'activa' && <PildoraLlamada />}
      {app === 'mensajes' ? (
        <div className="min-h-0 flex-1">
          <MensajesApp />
        </div>
      ) : (
        <BeloApp sinCabecera={sinCabecera} saldo={saldo} protegido={protegido} pantalla={pantalla} />
      )}
      <Dock />

      <AnimatePresence>{llamada === 'entrante' && <LlamadaEntrante />}</AnimatePresence>
      <AnimatePresence>{intervencion && <Intervencion />}</AnimatePresence>
      <AnimatePresence>{llamadaFamiliar && <LlamadaFamiliarRosa />}</AnimatePresence>
    </div>
  );
}

/** Barra de apps del teléfono de Rosa: el chat y Belo son apps distintas. */
function Dock() {
  const app = useDemo((s) => s.appRosa);
  const abrir = useDemo((s) => s.abrirApp);
  const apps = [
    { id: 'mensajes' as const, label: 'Mensajes', Icono: MessageCircle, color: 'bg-verde' },
    { id: 'belo' as const, label: 'Belo', Icono: Wallet, color: 'bg-cobalto' },
  ];
  return (
    <nav className="flex shrink-0 justify-center gap-8 border-t border-linea/70 bg-papel px-4 pb-2 pt-2" aria-label="Apps del teléfono">
      {apps.map(({ id, label, Icono, color }) => (
        <button key={id} type="button" onClick={() => abrir(id)} className="flex flex-col items-center gap-0.5" aria-pressed={app === id}>
          <span className={`grid size-10 place-items-center rounded-[12px] text-white transition ${color} ${app === id ? '' : 'opacity-60'}`}>
            <Icono className="size-5" aria-hidden />
          </span>
          <span className={`text-[11px] ${app === id ? 'font-bold text-tinta' : 'text-tinta-3'}`}>{label}</span>
        </button>
      ))}
    </nav>
  );
}

function BeloApp({ sinCabecera, saldo, protegido, pantalla }: { sinCabecera: boolean; saldo: number; protegido: number; pantalla: string }) {
  return (
    <>
      {!sinCabecera && (
        <header className="flex shrink-0 items-end justify-between border-b border-linea/70 px-5 pb-3 pt-1">
          <div>
            <p className="text-[15px] text-tinta-2">
              <span className="font-bold text-cobalto">Belo</span> · Hola, Rosa
            </p>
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
            {pantalla === 'enviar' && <Enviar />}
            {pantalla === 'revision' && <Revision />}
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
    </>
  );
}
