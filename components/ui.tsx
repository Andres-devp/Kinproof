'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import {
  BadgeCheck,
  Ban,
  Brain,
  EyeOff,
  HandCoins,
  type LucideIcon,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  Timer,
} from 'lucide-react';
import type { IconoPrueba } from '@/lib/types';

type Variante = 'primario' | 'secundario' | 'texto' | 'peligro' | 'exito' | 'claro';

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-tinta text-white hover:bg-black min-h-[60px] text-[19px] font-bold',
  secundario: 'bg-white text-tinta border border-tinta/15 hover:border-tinta/40 min-h-[56px] text-[18px] font-medium',
  texto: 'text-tinta-2 underline decoration-tinta/25 underline-offset-4 hover:text-tinta min-h-[44px] text-[16px] font-medium',
  peligro: 'bg-white text-rojo-oscuro min-h-[52px] text-[17px] font-bold',
  exito: 'bg-verde text-white min-h-[60px] text-[19px] font-bold',
  claro: 'bg-white/15 text-white hover:bg-white/25 min-h-[44px] text-[15px] font-bold',
};

export function Boton({
  variante = 'primario',
  icono,
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; icono?: ReactNode }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex w-full items-center justify-center gap-2 rounded-[14px] px-4 transition active:scale-[0.985] disabled:opacity-40 ${VARIANTES[variante]} ${className}`}
    >
      {icono}
      {children}
    </button>
  );
}

const ICONOS: Record<IconoPrueba, LucideIcon> = {
  '📱': Smartphone,
  '💸': HandCoins,
  '🚫': Ban,
  '✅': BadgeCheck,
  '⏰': Timer,
  '🤫': EyeOff,
  '📞': PhoneCall,
  '🧠': Brain,
  '🛡️': ShieldCheck,
};

export function IconoDePrueba({ icono, className = 'size-[18px]' }: { icono: IconoPrueba; className?: string }) {
  const I = ICONOS[icono] ?? BadgeCheck;
  return <I className={className} strokeWidth={2} aria-hidden />;
}

/** Etiqueta pequeña en mono, para rótulos tipo "VEREDICTO", "POR QUÉ". */
export function Rotulo({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`font-mono text-[11px] font-medium uppercase tracking-[0.08em] ${className}`}>{children}</p>;
}
