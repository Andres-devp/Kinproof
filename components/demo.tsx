'use client';

import { useSyncExternalStore } from 'react';
import { CarlosApp } from '@/components/carlos/carlos-app';
import { Guia } from '@/components/guia';
import { PhoneFrame } from '@/components/phone-frame';
import { PresenterPanel } from '@/components/presenter-panel';
import { RosaApp } from '@/components/rosa/rosa-app';
import { useDemo } from '@/lib/store';

const noop = () => () => {};

/** true solo en el cliente (el estado de la demo es aleatorio y no debe hidratarse desde el servidor). */
function useMontado() {
  return useSyncExternalStore(noop, () => true, () => false);
}

const MQ = '(min-width: 1024px)';
function suscribirMQ(cb: () => void) {
  const mq = window.matchMedia(MQ);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function useEsEscritorio() {
  return useSyncExternalStore(suscribirMQ, () => window.matchMedia(MQ).matches, () => true);
}

function TabsMovil() {
  const tab = useDemo((s) => s.tabMovil);
  const setTab = useDemo((s) => s.setTab);
  const sinLeerCarlos = useDemo((s) => s.sinLeerCarlos);
  const sinLeerRosa = useDemo((s) => s.sinLeerRosa);
  const opciones = [
    { id: 'rosa' as const, label: 'Rosa', sub: 'VE', badge: sinLeerRosa },
    { id: 'carlos' as const, label: 'Carlos', sub: 'CL', badge: sinLeerCarlos },
  ];
  return (
    <div role="tablist" aria-label="Teléfono" className="grid grid-cols-2 border-b border-linea">
      {opciones.map((o) => (
        <button
          key={o.id}
          role="tab"
          type="button"
          aria-selected={tab === o.id}
          onClick={() => setTab(o.id)}
          className={`relative -mb-px flex min-h-[44px] items-center justify-center gap-1.5 border-b-2 text-[15px] font-bold transition ${
            tab === o.id ? 'border-tinta text-tinta' : 'border-transparent text-tinta-3'
          }`}
        >
          {o.label} <span className="font-mono text-[10.5px] font-medium text-tinta-3">{o.sub}</span>
          {o.badge > 0 && tab !== o.id && (
            <span className="grid size-[18px] place-items-center rounded-full bg-rojo text-[10.5px] font-bold text-white">{o.badge}</span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Mini ilustración del momento wow: el mismo texto, dos remitentes, dos veredictos. */
function DosVeredictos() {
  const filas = [
    { numero: '+58 412 555 0199', nota: 'número nuevo', veredicto: 'Ese no es Carlos', color: 'bg-rojo' },
    { numero: '+56 9 8123 4567', nota: 'verificado desde 2023', veredicto: 'Es Carlos de verdad', color: 'bg-verde' },
  ];
  return (
    <div className="mt-5 overflow-hidden rounded-[16px] border border-linea bg-white">
      <p className="border-b border-linea px-4 py-3 text-[14px] italic leading-snug text-tinta-2">«Mamá, soy Carlos. Mándame US$120 por pago móvil…»</p>
      {filas.map((f) => (
        <div key={f.numero} className="flex items-center gap-3 border-b border-linea px-4 py-2.5 last:border-b-0">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[12px]">{f.numero}</p>
            <p className="text-[11.5px] text-tinta-3">{f.nota}</p>
          </div>
          <span className={`shrink-0 rounded-[8px] px-2.5 py-1 text-[12.5px] font-bold text-white ${f.color}`}>{f.veredicto}</span>
        </div>
      ))}
    </div>
  );
}

export function Demo() {
  const montado = useMontado();
  const escritorio = useEsEscritorio();
  const tab = useDemo((s) => s.tabMovil);
  const vibrar = useDemo((s) => s.vibrarCarlos);

  if (!montado) {
    return <div className="mx-auto h-[740px] w-full max-w-[360px] animate-pulse rounded-[2.9rem] bg-papel-2" aria-label="Cargando demo" />;
  }

  if (!escritorio) {
    return (
      <div className="flex flex-col gap-3 px-3">
        <TabsMovil />
        <Guia compacta />
        <div className="overflow-hidden rounded-[18px] border border-linea">
          {tab === 'rosa' ? (
            <PhoneFrame etiqueta="Rosa">
              <div className="h-full pt-2">
                <RosaApp />
              </div>
            </PhoneFrame>
          ) : (
            <PhoneFrame etiqueta="Carlos" vibrar={vibrar}>
              <div className="h-full pt-2">
                <CarlosApp />
              </div>
            </PhoneFrame>
          )}
        </div>
        <details className="mt-2">
          <summary className="cursor-pointer list-none py-2 text-center font-mono text-[11px] uppercase tracking-wide text-tinta-3">Panel del presentador ↓</summary>
          <PresenterPanel />
        </details>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1320px] items-start gap-x-10 gap-y-10 px-6 xl:grid-cols-[minmax(300px,360px)_auto_auto] xl:justify-center">
      <aside className="flex flex-col gap-8 xl:sticky xl:top-6">
        <div>
          <h2 className="font-display text-[44px] font-extrabold leading-[0.95] tracking-[-0.03em]">
            El mismo mensaje,
            <br />
            dos veredictos.
          </h2>
          <p className="mt-4 text-[15.5px] leading-relaxed text-tinta-2">
            Kinproof no adivina si algo «parece estafa»: revisa si de verdad viene de la familia de Rosa.
          </p>
          <DosVeredictos />
        </div>
        <Guia />
        <PresenterPanel />
      </aside>
      <div className="flex flex-wrap justify-center gap-10 xl:contents">
        <PhoneFrame etiqueta="Rosa, 68" sublabel="Valencia · VE · recibe remesas">
          <RosaApp />
        </PhoneFrame>
        <PhoneFrame etiqueta="Carlos, 31" sublabel="Santiago · CL · guardián" vibrar={vibrar}>
          <CarlosApp />
        </PhoneFrame>
      </div>
    </div>
  );
}
