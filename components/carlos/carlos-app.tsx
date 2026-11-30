'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Brain,
  Hand,
  type LucideIcon,
  PauseCircle,
  Phone,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import { LogoMark } from '@/components/logo';
import { Boton, Rotulo } from '@/components/ui';
import { GRAFO } from '@/lib/familia';
import { type Alerta, useDemo } from '@/lib/store';
import { LlamadaFamiliarCarlos } from '@/components/llamada-familiar';
import { BadgeAhorro } from './badge-ahorro';

const fmt = (n: number) => n.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ENVIO_USD = 150;

const ICONO_FEED: Record<string, LucideIcon> = {
  '💸': ArrowUpRight,
  '🛡️': ShieldCheck,
  '⚠️': AlertTriangle,
  '🧠': Brain,
  '⏸️': PauseCircle,
  '📞': Phone,
};

function haceCuanto(ts: number) {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'ahora';
  if (s < 3600) return `${Math.round(s / 60)} min`;
  if (s < 86400) return `${Math.round(s / 3600)} h`;
  return `${Math.round(s / 86400)} d`;
}

/** Notificación push que baja por encima de la app, como en iOS/Android. */
function Push() {
  const vibrar = useDemo((s) => s.vibrarCarlos);
  const alerta = useDemo((s) => s.alertasCarlos.find((a) => !a.resuelta));
  const [visible, setVisible] = useState<number | null>(null);

  useEffect(() => {
    if (!vibrar) return;
    const mostrar = setTimeout(() => setVisible(vibrar), 0);
    const ocultar = setTimeout(() => setVisible((v) => (v === vibrar ? null : v)), 5200);
    return () => {
      clearTimeout(mostrar);
      clearTimeout(ocultar);
    };
  }, [vibrar]);

  return (
    <AnimatePresence>
      {visible && alerta && (
        <motion.button
          type="button"
          onClick={() => setVisible(null)}
          initial={{ y: -90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -90, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="absolute inset-x-2 top-1 z-30 flex gap-3 rounded-[18px] bg-white/95 p-3 text-left shadow-[0_12px_30px_-10px_rgb(0_0_0/0.35)] ring-1 ring-black/5 backdrop-blur"
          aria-label="Notificación"
        >
          <LogoMark className="size-9 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between">
              <span className="text-[13px] font-bold">Kinproof</span>
              <span className="text-[11px] text-tinta-3">ahora</span>
            </span>
            <span className="block text-[13.5px] font-bold leading-snug">{alerta.titulo}</span>
            <span className="block truncate text-[12.5px] text-tinta-2">{alerta.texto}</span>
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

function TarjetaAlerta({ a }: { a: Alerta }) {
  const responder = useDemo((s) => s.carlosResponde);
  const llamar = useDemo((s) => s.carlosLlamaAMama);
  const esPausa = a.tipo === 'pausa';
  const robado = useDemo((s) => s.mensaje?.escenario === 'E5');

  if (a.resuelta) {
    return (
      <motion.article layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 border-y border-linea/70 px-4 py-3">
        <span className="grid size-9 place-items-center rounded-[10px] bg-verde-claro text-verde">
          <ShieldCheck className="size-5" aria-hidden />
        </span>
        <div>
          <p className="text-[14px] font-bold">Resuelto · mamá está protegida</p>
          <p className="text-[12.5px] text-tinta-2">{a.texto}</p>
        </div>
      </motion.article>
    );
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="bg-rojo px-4 pb-4 pt-3.5 text-white"
      role="alert"
    >
      <div className="flex items-center gap-2">
        {esPausa ? <Hand className="size-4" aria-hidden /> : <AlertTriangle className="size-4" aria-hidden />}
        <Rotulo className="text-white/80">{esPausa ? 'Necesita tu confirmación' : 'Posible suplantación'}</Rotulo>
      </div>
      <p className="mt-1.5 font-display text-[23px] font-extrabold leading-[1.05] tracking-[-0.01em]">{a.titulo}</p>
      <p className="mt-1 font-mono text-[11.5px] leading-snug text-white/80">{a.texto}</p>
      {esPausa && (
        <p className="mt-2 text-[12.5px] font-medium text-white/90">
          {a.faceIdFallido ? '🔒 Face ID no te reconoció. Solo Carlos puede aprobar este pago.' : robado ? '🔒 Para aprobar se pide Face ID.' : 'La alerta también les llegó a Ana y Luis.'}
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Boton variante="peligro" className="col-span-2" onClick={() => responder('no_soy_yo')} icono={<ShieldX className="size-[18px]" aria-hidden />}>
          No soy yo
        </Boton>
        <Boton variante="claro" onClick={llamar} icono={<Phone className="size-4" aria-hidden />}>
          Llamar
        </Boton>
        <Boton variante="claro" onClick={() => responder('si_soy_yo')}>
          Sí, soy yo
        </Boton>
      </div>
    </motion.article>
  );
}

export function CarlosApp() {
  const saldo = useDemo((s) => s.saldoCarlosUSD);
  const protegido = useDemo((s) => s.protegidoUSD);
  const alertas = useDemo((s) => s.alertasCarlos);
  const feed = useDemo((s) => s.feedCarlos);
  const enviar = useDemo((s) => s.enviarAMama);
  const llamada = useDemo((s) => s.llamadaFamiliar);
  const llamarMama = useDemo((s) => s.carlosLlamaAMama);
  const robado = useDemo((s) => s.mensaje?.escenario === 'E5');
  const pendientes = alertas.filter((a) => !a.resuelta);
  const visibles = pendientes.length ? pendientes.slice(0, 1) : alertas.slice(0, 1);

  const circulo = [
    { ...GRAFO.titular, rol: 'Protegida' },
    ...GRAFO.familiares.map((f) => ({ ...f, rol: f.esGuardian ? 'Guardián' : 'Recibe alertas' })),
  ];

  return (
    <div className="relative h-full">
      <Push />
      <AnimatePresence>{llamada && <LlamadaFamiliarCarlos />}</AnimatePresence>
      <div className="h-full overflow-y-auto no-scrollbar text-tinta">
        {robado && (
          <p className="bg-tinta px-4 py-2 text-[12.5px] font-bold leading-snug text-white">
            📵 Escenario E5: a Carlos le robaron este celular. Lo tiene el ladrón, que intenta aprobar el pago.
          </p>
        )}
        <section className="px-4 pb-4 pt-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-full bg-tinta font-display text-[14px] font-bold text-white">C</span>
              <span className="text-[14px] font-bold">Carlos Méndez</span>
            </div>
            <span className="flex items-center gap-1 rounded-full border border-linea px-2 py-0.5 font-mono text-[11px] font-medium">
              <ShieldCheck className="size-3.5 text-verde" aria-hidden /> US${protegido} protegidos
            </span>
          </div>
          <Rotulo className="mt-4 text-tinta-3">Saldo disponible</Rotulo>
          <p className="font-display text-[40px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
            <span className="mr-1 text-[20px] text-tinta-3">US$</span>
            {fmt(saldo)}
          </p>
          <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
            <Boton className="min-h-[52px]! text-[16px]!" onClick={() => enviar(ENVIO_USD)} disabled={saldo < ENVIO_USD} icono={<ArrowUpRight className="size-4" aria-hidden />}>
              Enviar US${ENVIO_USD}
            </Boton>
            <Boton variante="secundario" className="min-h-[52px]! w-auto! px-4! text-[16px]!" onClick={llamarMama} icono={<Phone className="size-4" aria-hidden />} aria-label="Llamar a mamá">
              Mamá
            </Boton>
          </div>
          <BadgeAhorro montoUSD={ENVIO_USD} />
        </section>

        <AnimatePresence initial={false}>
          {visibles.map((a) => (
            <TarjetaAlerta key={a.id} a={a} />
          ))}
        </AnimatePresence>

        <section className="px-4 pt-4">
          <div className="flex items-baseline justify-between">
            <Rotulo className="text-tinta-3">Círculo de mamá</Rotulo>
            <span className="text-[11.5px] text-tinta-3">Las alertas llegan a los 3</span>
          </div>
          <ul className="mt-1.5 divide-y divide-linea/70">
            {circulo.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <span
                  className={`grid size-8 place-items-center rounded-full text-[13px] font-bold ${
                    p.id === 'rosa' ? 'bg-verde text-white' : p.id === 'carlos' ? 'bg-tinta text-white' : 'bg-papel-2 text-tinta'
                  }`}
                >
                  {p.nombre[0]}
                </span>
                <span className="flex-1 text-[14px] font-medium">{p.nombre.split(' ')[0]}</span>
                <span className="font-mono text-[11px] text-tinta-3">{p.pais}</span>
                <span className={`w-[96px] text-right text-[12px] ${p.id === 'rosa' ? 'font-bold text-verde' : 'text-tinta-2'}`}>{p.rol}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-4 pb-4 pt-4">
          <Rotulo className="text-tinta-3">Actividad</Rotulo>
          <ul className="mt-1.5 divide-y divide-linea/70">
            {feed.slice(0, 6).map((f) => {
              const I = ICONO_FEED[f.icono] ?? ArrowUpRight;
              const color = f.tono === 'rojo' ? 'bg-rojo-claro text-rojo' : f.tono === 'verde' ? 'bg-verde-claro text-verde' : 'bg-papel-2 text-tinta';
              return (
                <li key={f.id} className="flex items-start gap-3 py-2.5">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-[9px] ${color}`}>
                    <I className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-bold leading-snug">{f.texto}</p>
                    {f.detalle && <p className="truncate text-[12px] text-tinta-2">{f.detalle}</p>}
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] text-tinta-3">{haceCuanto(f.ts)}</span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
