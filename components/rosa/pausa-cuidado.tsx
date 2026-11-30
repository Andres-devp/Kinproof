'use client';

import { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import { Boton, Rotulo } from '@/components/ui';
import { GRAFO, guardian, primerNombre } from '@/lib/familia';
import { FRASES } from '@/lib/frases';
import { etiquetaLlamar, useContactoParaLlamar, useDemo } from '@/lib/store';
import { hablar } from '@/lib/voz';

/** En la demo el reloj corre 30× más rápido: 15 minutos ≈ 30 segundos. */
const ACELERACION = 30;

export function PausaCuidado() {
  const pausa = useDemo((s) => s.pausa);
  const saltarEspera = useDemo((s) => s.saltarEspera);
  const segunda = useDemo((s) => s.segundaConfirmacion);
  const llamar = useDemo((s) => s.llamarVerificado);
  const contacto = useContactoParaLlamar();
  const g = guardian();
  const totalMs = GRAFO.reglasAceptadas.minutosEspera * 60_000;
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    hablar(FRASES.pausa(primerNombre(g)));
  }, [g]);

  useEffect(() => {
    if (pausa?.estado !== 'esperando') return;
    const t = setInterval(() => setAhora(Date.now()), 250);
    return () => clearInterval(t);
  }, [pausa?.estado]);

  const restante = pausa ? Math.max(0, totalMs - (ahora - pausa.inicio) * ACELERACION) : 0;

  useEffect(() => {
    if (pausa?.estado === 'esperando' && restante === 0) saltarEspera();
  }, [restante, pausa?.estado, saltarEspera]);

  if (!pausa) return null;
  const mm = String(Math.floor(restante / 60_000)).padStart(2, '0');
  const ss = String(Math.floor((restante % 60_000) / 1000)).padStart(2, '0');
  const progreso = 1 - restante / totalMs;

  if (pausa.estado === 'segunda_confirmacion') {
    return (
      <div className="flex flex-1 flex-col">
        <div className="px-5 pt-6">
          <Rotulo className="text-ambar">Segunda confirmación</Rotulo>
          <h2 className="mt-1 font-display text-[40px] font-extrabold leading-[0.95] tracking-[-0.02em]">¿Segura?</h2>
          <p className="mt-4 text-[18px] leading-relaxed">
            La cuenta <strong className="font-mono text-[16px]">{pausa.cuenta}</strong> no es de nadie de tu familia y {primerNombre(g)} todavía no
            responde.
          </p>
          <p className="mt-3 text-[15px] text-tinta-2">La plata es tuya y tú decides. Nadie puede bloquearte para siempre.</p>
        </div>
        <div className="mt-auto flex flex-col gap-2 px-4 pb-3 pt-4">
          <Boton onClick={() => segunda(false)}>No, cancelar el pago</Boton>
          <Boton variante="secundario" onClick={() => segunda(true)}>
            Sí, pagar US${pausa.montoUSD}
          </Boton>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="px-5 pt-6">
        <Rotulo className="text-cobalto">Pausa de cuidado</Rotulo>
        <h2 className="mt-1 font-display text-[40px] font-extrabold leading-[0.95] tracking-[-0.02em]">Esperando a {primerNombre(g)}</h2>
        <p className="mt-4 text-[18px] leading-relaxed">
          Tú elegiste que los pagos a <strong>cuentas nuevas de más de US${GRAFO.reglasAceptadas.pausaBeneficiarioNuevoUSD}</strong> esperen a{' '}
          {primerNombre(g)}. Ya le avisamos.
        </p>
      </div>

      <div className="mx-5 mt-6 border-y border-linea/70 py-4">
        <div className="flex items-end justify-between">
          <div>
            <Rotulo className="text-tinta-3">En pausa</Rotulo>
            <p className="text-[17px] font-bold">US${pausa.montoUSD} → {pausa.cuenta}</p>
          </div>
          <span className="font-mono text-[30px] font-medium tabular-nums leading-none" aria-label={`Quedan ${mm} minutos ${ss} segundos`}>
            {mm}:{ss}
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-papel-2">
          <div className="h-full bg-cobalto transition-[width] duration-200" style={{ width: `${progreso * 100}%` }} />
        </div>
      </div>

      <div className="mt-auto flex flex-col gap-2 px-4 pb-3 pt-4">
        <Boton onClick={() => llamar()} icono={<Phone className="size-[18px]" aria-hidden />}>
          {etiquetaLlamar(contacto)}
        </Boton>
        <Boton variante="texto" onClick={saltarEspera}>
          Saltar espera (demo)
        </Boton>
      </div>
    </div>
  );
}
