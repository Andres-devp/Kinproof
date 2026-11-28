'use client';

import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  etiqueta: string;
  sublabel?: string;
  vibrar?: number;
  fondo?: string;
  overlay?: ReactNode;
}

/** Marco de celular. En móvil (< lg) se vuelve pantalla completa sin bisel. */
export function PhoneFrame({ children, etiqueta, sublabel, vibrar = 0, fondo = 'bg-white', overlay }: Props) {
  return (
    <figure className="flex flex-col items-center gap-3" aria-label={`Teléfono de ${etiqueta}`}>
      <figcaption className="hidden w-full flex-col gap-0.5 px-2 lg:flex">
        <span className="font-display text-[20px] font-extrabold leading-none">{etiqueta}</span>
        {sublabel && <span className="font-mono text-[11px] uppercase tracking-wide text-tinta-3">{sublabel}</span>}
      </figcaption>
      <div
        key={vibrar}
        className={`relative w-full lg:w-[360px] ${vibrar ? 'animate-vibrar' : ''} lg:rounded-[2.9rem] lg:bg-[#0d0d0d] lg:p-[10px] lg:shadow-[0_30px_60px_-35px_rgb(0_0_0/0.6)]`}
      >
        <div className={`relative flex h-[calc(100dvh-12.5rem)] min-h-[540px] flex-col overflow-hidden lg:h-[740px] lg:rounded-[2.35rem] ${fondo}`}>
          <div className="hidden h-11 shrink-0 items-center justify-between px-7 pt-1 text-[14px] font-bold text-tinta lg:flex">
            <span className="tabular-nums">10:42</span>
            <span className="absolute left-1/2 top-2.5 h-[25px] w-[96px] -translate-x-1/2 rounded-full bg-[#0d0d0d]" aria-hidden />
            <span className="flex items-center gap-1.5" aria-hidden>
              <svg viewBox="0 0 18 12" className="h-2.5 w-4 fill-current">
                <rect x="0" y="8" width="3" height="4" rx="1" />
                <rect x="5" y="5" width="3" height="7" rx="1" />
                <rect x="10" y="2.5" width="3" height="9.5" rx="1" />
                <rect x="15" y="0" width="3" height="12" rx="1" />
              </svg>
              <svg viewBox="0 0 26 12" className="h-3 w-6">
                <rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" opacity="0.4" />
                <rect x="2" y="2" width="15" height="8" rx="1.6" fill="currentColor" />
              </svg>
            </span>
          </div>
          <div className="relative min-h-0 flex-1">{children}</div>
          {overlay}
        </div>
      </div>
    </figure>
  );
}
