'use client';

import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { BadgeCheck, Building2, Phone, PhoneOff, TriangleAlert } from 'lucide-react';
import { Rotulo } from '@/components/ui';
import { useDemo } from '@/lib/store';

function useCronometro(inicio: number, activo: boolean) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    if (!activo) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [activo]);
  const seg = activo ? Math.max(0, Math.floor((ahora - inicio) / 1000)) : 0;
  return `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(seg % 60).padStart(2, '0')}`;
}

function BotonRedondo({ color, onClick, etiqueta, children, pulso = false }: { color: string; onClick: () => void; etiqueta: string; children: React.ReactNode; pulso?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-2 text-[14px] text-white/80">
      <span className={`relative grid size-[66px] place-items-center rounded-full ${color}`}>
        {pulso && <span className={`absolute inset-0 animate-anillo rounded-full ${color}`} />}
        <span className="relative">{children}</span>
      </span>
      {etiqueta}
    </button>
  );
}

interface PantallaProps {
  titulo: string;
  subtitulo: string;
  verificado?: boolean;
  banco?: boolean;
  estado: string;
  /** Lo que dice la otra persona, visible cuando la llamada está conectada. */
  frase?: { quien: string; texto: string };
  aviso?: string;
  pista?: string;
  acciones: React.ReactNode;
}

function PantallaLlamada({ titulo, subtitulo, verificado, banco, estado, frase, aviso, pista, acciones }: PantallaProps) {
  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
      className="absolute inset-0 z-40 flex flex-col items-center justify-between bg-[#161616] px-5 pb-10 pt-14 text-white"
      role="dialog"
      aria-label={`Llamada con ${titulo}`}
    >
      <div className="w-full text-center">
        <Rotulo className="text-white/50">{estado}</Rotulo>
        <p className="mt-3 font-display text-[34px] font-extrabold leading-none tracking-[-0.02em]">{titulo}</p>
        <p className="mt-2 font-mono text-[13px] text-white/60">{subtitulo}</p>
        {verificado && (
          <p className="mx-auto mt-3 flex w-fit items-center gap-1.5 rounded-full bg-verde/20 px-3 py-1 text-[12.5px] font-bold text-[#7ee2a8]">
            <BadgeCheck className="size-4" aria-hidden /> Número verificado por Belo
          </p>
        )}
        {banco && (
          <p className="mx-auto mt-3 flex w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12.5px] font-bold">
            <Building2 className="size-4" aria-hidden /> Número oficial del banco
          </p>
        )}
      </div>

      <div className="flex w-full flex-col gap-3">
        {frase && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-[16px] bg-white/10 px-4 py-3">
            <p className="text-[12px] font-bold uppercase tracking-wide text-white/50">{frase.quien} dice</p>
            <p className="mt-1 text-[17px] leading-snug">«{frase.texto}»</p>
          </motion.div>
        )}
        {aviso && (
          <p className="flex items-start gap-2 rounded-[14px] bg-ambar/25 px-3.5 py-2.5 text-[14px] leading-snug text-[#ffd98a]">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> Kinproof: {aviso}
          </p>
        )}
        {pista && <p className="text-center font-mono text-[11.5px] uppercase tracking-wide text-white/50">{pista}</p>}
      </div>

      <div className="flex w-full justify-around">{acciones}</div>
    </motion.div>
  );
}

/** Llamada familiar en el teléfono de Rosa: ella llama a un número de confianza, o Carlos la llama a ella. */
export function LlamadaFamiliarRosa() {
  const l = useDemo((s) => s.llamadaFamiliar);
  const contestar = useDemo((s) => s.contestarFamiliar);
  const colgar = useDemo((s) => s.colgarFamiliar);
  const tiempo = useCronometro(l?.inicio ?? 0, l?.estado === 'conectada');
  if (!l) return null;
  const c = l.contacto;
  const conectada = l.estado === 'conectada';
  const titulo = c.tipo === 'banco' ? 'Tu banco' : c.nombre;
  const colgarBtn = (
    <BotonRedondo color="bg-rojo" onClick={colgar} etiqueta={conectada ? 'Colgar' : l.de === 'carlos' ? 'Rechazar' : 'Cancelar'}>
      <PhoneOff className="size-7" aria-hidden />
    </BotonRedondo>
  );

  return (
    <PantallaLlamada
      titulo={titulo}
      subtitulo={c.numero}
      verificado={c.tipo === 'familia'}
      banco={c.tipo === 'banco'}
      estado={conectada ? `En llamada · ${tiempo}` : l.de === 'carlos' ? 'Te está llamando' : 'Llamando…'}
      frase={conectada ? { quien: titulo, texto: l.frase } : undefined}
      aviso={l.aviso}
      pista={
        !conectada && l.de === 'rosa' && c.id === 'carlos'
          ? 'Contesta en el teléfono de Carlos →'
          : conectada && l.confirmaEstafa
            ? 'Cuelga para volver a Belo'
            : undefined
      }
      acciones={
        !conectada && l.de === 'carlos' ? (
          <>
            {colgarBtn}
            <BotonRedondo color="bg-verde" onClick={contestar} etiqueta="Contestar" pulso>
              <Phone className="size-7" aria-hidden />
            </BotonRedondo>
          </>
        ) : (
          colgarBtn
        )
      }
    />
  );
}

/** La misma llamada vista desde el teléfono de Carlos. */
export function LlamadaFamiliarCarlos() {
  const l = useDemo((s) => s.llamadaFamiliar);
  const contestar = useDemo((s) => s.contestarFamiliar);
  const colgar = useDemo((s) => s.colgarFamiliar);
  const tiempo = useCronometro(l?.inicio ?? 0, l?.estado === 'conectada');
  // Solo le concierne si Rosa lo llama a él, o si él llama a Rosa.
  if (!l || (l.de === 'rosa' && l.contacto.id !== 'carlos')) return null;
  const conectada = l.estado === 'conectada';
  const entrante = l.de === 'rosa';
  const colgarBtn = (
    <BotonRedondo color="bg-rojo" onClick={colgar} etiqueta={conectada ? 'Colgar' : entrante ? 'Rechazar' : 'Cancelar'}>
      <PhoneOff className="size-7" aria-hidden />
    </BotonRedondo>
  );

  return (
    <PantallaLlamada
      titulo="Mamá"
      subtitulo="+58 414 555 0001"
      verificado
      estado={conectada ? `En llamada · ${tiempo}` : entrante ? 'Te está llamando' : 'Llamando…'}
      frase={conectada ? { quien: 'Tú (Carlos)', texto: l.frase } : undefined}
      pista={!conectada && !entrante ? 'Contesta en el teléfono de Rosa ←' : undefined}
      acciones={
        !conectada && entrante ? (
          <>
            {colgarBtn}
            <BotonRedondo color="bg-verde" onClick={contestar} etiqueta="Contestar" pulso>
              <Phone className="size-7" aria-hidden />
            </BotonRedondo>
          </>
        ) : (
          colgarBtn
        )
      }
    />
  );
}
