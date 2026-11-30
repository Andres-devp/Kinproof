'use client';

import { useState } from 'react';
import { PenLine, PhoneIncoming, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ESCENARIOS, type EscenarioId } from '@/lib/escenarios';
import { useDemo } from '@/lib/store';
import { setSilencio } from '@/lib/voz';

const PUNTO: Record<EscenarioId, string> = { E1: 'bg-rojo', E2: 'bg-verde', E3: 'bg-verde', E5: 'bg-ambar' };

export function PresenterPanel() {
  const recibir = useDemo((s) => s.recibirMensaje);
  const simularLlamada = useDemo((s) => s.simularLlamada);
  const abrirProbar = useDemo((s) => s.abrirProbar);
  const reiniciar = useDemo((s) => s.reiniciar);
  const modoVivo = useDemo((s) => s.modoVivo);
  const setModoVivo = useDemo((s) => s.setModoVivo);
  const setTab = useDemo((s) => s.setTab);
  const mensaje = useDemo((s) => s.mensaje);
  const [mudo, setMudo] = useState(false);

  const fila = 'flex w-full items-center gap-3 border-b border-linea py-2.5 text-left text-[14px] transition hover:bg-white/60';

  return (
    <section aria-label="Panel del presentador">
      <div className="flex items-baseline justify-between">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-tinta-3">Panel del presentador</p>
        <button type="button" onClick={reiniciar} className="flex items-center gap-1 text-[12.5px] font-medium text-tinta-2 hover:text-tinta">
          <RotateCcw className="size-3.5" aria-hidden /> Reiniciar
        </button>
      </div>

      <p className="mt-1.5 text-[13px] leading-snug text-tinta-2">
        Elige qué le llega a Rosa. Cada escenario reinicia su chat y las alertas de Carlos.
      </p>
      <div className="mt-3 border-t border-linea">
        {(['E1', 'E2', 'E3'] as EscenarioId[]).map((k) => {
          const e = ESCENARIOS[k];
          const activo = mensaje?.escenario === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => {
                recibir(k);
                setTab('rosa');
              }}
              className={fila}
              aria-current={activo}
            >
              <span className="w-6 font-mono text-[12px] text-tinta-3">{k}</span>
              <span className={`size-2 rounded-full ${PUNTO[k]}`} aria-hidden />
              <span className={`flex-1 ${activo ? 'font-bold' : ''}`}>{e.etiqueta}</span>
              <span className="font-mono text-[11px] text-tinta-3">{e.remitente}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            simularLlamada();
            setTab('rosa');
          }}
          className={fila}
        >
          <span className="w-6 font-mono text-[12px] text-tinta-3">E4</span>
          <PhoneIncoming className="size-3.5 text-rojo" aria-hidden />
          <span className="flex-1">Estafa por llamada</span>
          <span className="font-mono text-[11px] text-tinta-3">voz clonada</span>
        </button>
        <button
          type="button"
          onClick={() => {
            recibir('E5');
            setTab('rosa');
          }}
          className={fila}
          aria-current={mensaje?.escenario === 'E5'}
        >
          <span className="w-6 font-mono text-[12px] text-tinta-3">E5</span>
          <span className={`size-2 rounded-full ${PUNTO.E5}`} aria-hidden />
          <span className={`flex-1 ${mensaje?.escenario === 'E5' ? 'font-bold' : ''}`}>{ESCENARIOS.E5.etiqueta}</span>
          <span className="font-mono text-[11px] text-tinta-3">número real</span>
        </button>
        <button
          type="button"
          onClick={() => {
            abrirProbar();
            setTab('rosa');
          }}
          className={fila}
        >
          <span className="w-6 font-mono text-[12px] text-tinta-3">✎</span>
          <PenLine className="size-3.5 text-cobalto" aria-hidden />
          <span className="flex-1 font-bold">Prueba el tuyo</span>
          <span className="font-mono text-[11px] text-tinta-3">texto o captura</span>
        </button>
      </div>

      <div className="mt-3 flex items-center gap-4 text-[13px]">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={modoVivo} onChange={(e) => setModoVivo(e.target.checked)} className="peer sr-only" />
          <span className="relative h-[18px] w-8 rounded-full bg-linea transition after:absolute after:left-[3px] after:top-[3px] after:size-3 after:rounded-full after:bg-white after:transition peer-checked:bg-cobalto peer-checked:after:translate-x-[14px] peer-focus-visible:ring-2 peer-focus-visible:ring-cobalto/40" />
          Usar la IA real (más lento)
        </label>
        <button
          type="button"
          onClick={() => {
            setSilencio(!mudo);
            setMudo(!mudo);
          }}
          className="ml-auto flex items-center gap-1 text-tinta-2 hover:text-tinta"
          aria-pressed={mudo}
        >
          {mudo ? <VolumeX className="size-4" aria-hidden /> : <Volume2 className="size-4" aria-hidden />} {mudo ? 'Sin voz' : 'Voz'}
        </button>
      </div>
    </section>
  );
}
