'use client';

import { useEffect, useState } from 'react';

interface Tasas {
  usdtClp: number;
  fuente: 'vivo' | 'respaldo';
  ts: number;
}

const COMISION_REMESADORA = 0.06;

export function BadgeAhorro({ montoUSD }: { montoUSD: number }) {
  const [tasas, setTasas] = useState<Tasas | null>(null);
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    let vivo = true;
    fetch('/api/tasas')
      .then((r) => r.json())
      .then((t: Tasas) => vivo && setTasas(t))
      .catch(() => vivo && setTasas({ usdtClp: 1043.49, fuente: 'respaldo', ts: Date.now() }));
    const i = setInterval(() => setAhora(Date.now()), 10_000);
    return () => {
      vivo = false;
      clearInterval(i);
    };
  }, []);

  const ahorro = Math.round(montoUSD * COMISION_REMESADORA);
  const clp = tasas ? Math.round(tasas.usdtClp * montoUSD).toLocaleString('es-CL') : '…';
  const haceSeg = tasas ? Math.max(1, Math.round((ahora - tasas.ts) / 1000)) : 0;

  return (
    <div className="mt-2.5 grid grid-cols-[1fr_auto] items-baseline gap-x-3 text-[12.5px] leading-snug">
      <p className="text-tinta-2">
        Comisión <strong className="text-tinta">0%</strong> · remesadora ~6%
      </p>
      <p className="font-bold text-verde">ahorras ~US${ahorro}</p>
      <p className="col-span-2 mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wide text-tinta-3">
        <span className={`size-1.5 rounded-full ${tasas?.fuente === 'vivo' ? 'bg-verde' : 'bg-tinta-3'}`} aria-hidden />
        ≈ CLP {clp} · {tasas?.fuente === 'vivo' ? `en vivo · hace ${haceSeg < 60 ? `${haceSeg}s` : `${Math.round(haceSeg / 60)}min`}` : 'tasa de respaldo'}
      </p>
    </div>
  );
}
