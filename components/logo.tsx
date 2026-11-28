/** Marca: sello cuadrado con dos cabezas (familia) unidas por un trazo de verificación. */
export function LogoMark({ className = 'size-7', invertida = false }: { className?: string; invertida?: boolean }) {
  const fondo = invertida ? '#ffffff' : '#121212';
  const figura = invertida ? '#121212' : '#ffffff';
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill={fondo} />
      <circle cx="11" cy="11.5" r="3.4" fill={figura} />
      <circle cx="21.5" cy="13" r="2.6" fill={figura} />
      <path d="M7.5 23.2 12.6 27l11.9-10.6" fill="none" stroke="#2340F5" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark />
      <span className="font-display text-[22px] font-extrabold tracking-[-0.02em] text-tinta">kinproof</span>
    </span>
  );
}
