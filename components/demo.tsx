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
        <div className="px-1 pb-1">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-cobalto">Demo interactiva</p>
          <h2 className="mt-1 font-display text-[32px] font-extrabold leading-none tracking-[-0.02em]">Dos teléfonos, una familia.</h2>
          <p className="mt-2 text-[15px] font-medium leading-snug text-tinta-2">Rosa tiene dos apps: su chat y Belo. Kinproof vive dentro de Belo y actúa cuando ella va a pagar. Carlos, su hijo, recibe las alertas. Cambia de teléfono con las pestañas.</p>
        </div>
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
          <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-cobalto">Demo interactiva</p>
          <h2 className="mt-2 font-display text-[40px] font-extrabold leading-[0.95] tracking-[-0.03em]">
            Dos teléfonos,
            <br />
            una familia.
          </h2>
          <p className="mt-3 text-[15.5px] font-medium leading-relaxed text-tinta-2">
            A la izquierda, Rosa: la mamá. Tiene dos apps, su chat y Belo. A la derecha, Carlos: su hijo en Chile, que recibe las alertas.
          </p>
          <div className="mt-4 border-l-2 border-cobalto pl-3 text-[14px] leading-relaxed text-tinta-2">
            <p className="font-bold text-tinta">Kinproof no lee el chat.</p>
            <p>
              Vive dentro de Belo y actúa en dos momentos: <strong className="text-tinta">al pagar a una cuenta nueva</strong> (frena el pago y pide la
              captura) o cuando Rosa <strong className="text-tinta">comparte una captura</strong> desde el chat.
            </p>
          </div>
        </div>
        <Guia />
        <PresenterPanel />
      </aside>
      <div className="flex flex-wrap justify-center gap-10 xl:contents">
        <PhoneFrame etiqueta="Rosa · la mamá" sublabel="Valencia, VE · recibe el mensaje">
          <RosaApp />
        </PhoneFrame>
        <PhoneFrame etiqueta="Carlos · el hijo" sublabel="Santiago, CL · recibe la alerta" vibrar={vibrar}>
          <CarlosApp />
        </PhoneFrame>
      </div>
    </div>
  );
}
