'use client';

import { Check } from 'lucide-react';
import { useDemo } from '@/lib/store';

interface Paso {
  texto: string;
  donde: 'Rosa' | 'Carlos' | 'Panel';
}

const PASOS: Paso[] = [
  { texto: 'En el chat de Rosa, un número nuevo dice ser Carlos y pide US$120. Ella va a pagar: toca la app «Belo» abajo.', donde: 'Rosa' },
  { texto: 'En Belo toca «Enviar plata» y luego «Enviar US$120».', donde: 'Rosa' },
  { texto: 'Kinproof frena el pago (cuenta nueva). Toca «Sí, revisar la captura»: sale rojo con las pruebas.', donde: 'Rosa' },
  { texto: 'Toca «Pagar igual»: el pago queda en pausa y a Carlos le llega la alerta.', donde: 'Rosa' },
  { texto: 'En el teléfono de Carlos toca «No soy yo»: el pago se bloquea en el teléfono de Rosa.', donde: 'Carlos' },
  { texto: 'Contraste: envía «E3 · Ana» y págale a la Sra. Carmen. Es una cuenta de siempre y pasa sin frenos.', donde: 'Panel' },
  { texto: 'Prueba el tuyo: en Belo toca «¿Eres tú?» y pega o sube un mensaje.', donde: 'Panel' },
];

function usePasoActual() {
  return useDemo((s) => {
    if (s.pagoLibre || (s.veredicto?.riesgo === 'verde' && s.veredicto.familiarVerificado)) return 6;
    if (s.protegidoUSD > 0 || s.cierre) return 5;
    if (s.pausa) return 4;
    if (s.veredicto && s.veredicto.riesgo !== 'verde') return 3;
    if (s.pantallaRosa === 'revision' || s.pantallaRosa === 'analizando') return 2;
    if (s.appRosa === 'belo') return 1;
    return 0;
  });
}

export function Guia({ compacta = false }: { compacta?: boolean }) {
  const actual = usePasoActual();

  if (compacta) {
    return (
      <div className="flex items-start gap-2.5 border-y border-linea py-2.5 text-[13.5px]" role="status" aria-live="polite">
        <span className="font-mono text-[12px] font-medium text-cobalto">{String(actual + 1).padStart(2, '0')}/07</span>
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
