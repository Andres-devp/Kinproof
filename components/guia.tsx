'use client';

import { Check } from 'lucide-react';
import { useDemo } from '@/lib/store';

interface Paso {
  texto: string;
  donde: 'Rosa' | 'Carlos' | 'Panel';
}

const PASOS: Paso[] = [
  { texto: 'A Rosa le piden plata desde un número nuevo. Toca «¿Eres tú?».', donde: 'Rosa' },
  { texto: 'Toca «Pregúntale algo que solo Carlos sabe».', donde: 'Rosa' },
  { texto: 'Toca «Pagar igual»: entra la pausa que Rosa eligió.', donde: 'Rosa' },
  { texto: 'A Carlos le llegó la alerta. Toca «No soy yo».', donde: 'Carlos' },
  { texto: 'El contraste: envía «E2 · Carlos real» y toca «¿Eres tú?».', donde: 'Panel' },
  { texto: 'Pega tu propio mensaje sospechoso en «Prueba el tuyo».', donde: 'Panel' },
];

function usePasoActual() {
  return useDemo((s) => {
    if (s.veredicto?.riesgo === 'verde' && s.veredicto.familiarVerificado) return 5;
    if (s.pausa?.estado === 'bloqueado' || s.protegidoUSD > 0) return 4;
    if (s.pausa) return 3;
    if (s.clave.estado === 'fallo') return 2;
    if (s.veredicto?.familiarSuplantado) return 1;
    return 0;
  });
}

export function Guia({ compacta = false }: { compacta?: boolean }) {
  const actual = usePasoActual();

  if (compacta) {
    return (
      <div className="flex items-start gap-2.5 border-y border-linea py-2.5 text-[13.5px]" role="status" aria-live="polite">
        <span className="font-mono text-[12px] font-medium text-cobalto">{String(actual + 1).padStart(2, '0')}/06</span>
        <span className="leading-snug">{PASOS[actual].texto}</span>
      </div>
    );
  }

  return (
    <section aria-label="Guía de la demo">
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-tinta-3">Pruébalo en 30 segundos</p>
      <ol className="mt-3 border-t border-linea" aria-live="polite">
        {PASOS.map((p, i) => {
          const hecho = i < actual;
          const activo = i === actual;
          return (
            <li key={p.texto} className={`flex gap-3 border-b border-linea py-2.5 text-[14px] leading-snug transition ${activo ? 'text-tinta' : hecho ? 'text-tinta-3' : 'text-tinta-2'}`}>
              <span className={`w-6 shrink-0 font-mono text-[12px] ${activo ? 'font-bold text-cobalto' : ''}`}>
                {hecho ? <Check className="mt-0.5 size-3.5 text-verde" strokeWidth={3} aria-label="hecho" /> : String(i + 1).padStart(2, '0')}
              </span>
              <span className={`flex-1 ${activo ? 'font-bold' : ''} ${hecho ? 'line-through decoration-tinta/20' : ''}`}>{p.texto}</span>
              {activo && <span className="shrink-0 font-mono text-[10.5px] uppercase tracking-wide text-cobalto">{p.donde}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
