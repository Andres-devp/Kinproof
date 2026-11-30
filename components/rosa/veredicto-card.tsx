'use client';

import { motion } from 'motion/react';
import { useEffect } from 'react';
import { Phone, Volume2, X } from 'lucide-react';
import { Boton, IconoDePrueba, Rotulo } from '@/components/ui';
import { familiarPorId, guardian, primerNombre } from '@/lib/familia';
import { etiquetaLlamar, useContactoParaLlamar, useDemo } from '@/lib/store';
import type { Riesgo } from '@/lib/types';
import { hablar } from '@/lib/voz';

export const TONO: Record<Riesgo, { bloque: string; icono: string; etiqueta: string }> = {
  verde: { bloque: 'bg-verde', icono: 'bg-verde-claro text-verde', etiqueta: 'Verde · es tu familia' },
  ambar: { bloque: 'bg-ambar', icono: 'bg-ambar-claro text-ambar', etiqueta: 'Ámbar · cuidado' },
  rojo: { bloque: 'bg-rojo', icono: 'bg-rojo-claro text-rojo', etiqueta: 'Rojo · no pagues' },
};

const FUENTE = { vivo: 'IA en vivo', cache: 'Respuesta precargada', respaldo: 'Modo respaldo, sin IA' } as const;

export function VeredictoCard() {
  const v = useDemo((s) => s.veredicto);
  const preguntarClave = useDemo((s) => s.preguntarClave);
  const pagarIgual = useDemo((s) => s.pagarIgual);
  const pagar = useDemo((s) => s.pagar);
  const llamar = useDemo((s) => s.llamarVerificado);
  const contacto = useContactoParaLlamar();
  const volver = useDemo((s) => s.volverInicio);
  const clave = useDemo((s) => s.clave);
  const pago = useDemo((s) => s.pago);
  const cancelar = useDemo((s) => s.cancelarPago);

  useEffect(() => {
    if (v?.explicacion) hablar(v.explicacion);
  }, [v?.explicacion]);

  if (!v) return null;
  const t = TONO[v.riesgo];
  const nombre = primerNombre(familiarPorId(v.familiarSuplantado ?? v.familiarVerificado)) || primerNombre(guardian());
  const puedePreguntar = v.acciones.includes('preguntar_clave') && clave.estado === 'idle';

  return (
    <div className="flex flex-1 flex-col">
      <motion.section
        initial={{ clipPath: 'inset(0 0 100% 0)' }}
        animate={{ clipPath: 'inset(0 0 0% 0)' }}
        transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
        className={`${t.bloque} px-5 pb-5 pt-3 text-white`}
        aria-live="assertive"
      >
        <div className="flex items-center justify-between">
          <Rotulo className="text-white/80">{t.etiqueta}</Rotulo>
          <button type="button" onClick={volver} className="grid size-9 place-items-center rounded-full bg-black/10 hover:bg-black/20" aria-label="Cerrar">
            <X className="size-4" />
          </button>
        </div>
        <h2 className="mt-2 font-display text-[44px] font-extrabold leading-[0.92] tracking-[-0.03em]">{v.titulo}</h2>
        <div className="mt-4 flex items-start gap-3">
          <button
            type="button"
            onClick={() => hablar(v.explicacion)}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-tinta"
            aria-label="Escuchar de nuevo"
          >
            <Volume2 className="size-[18px]" />
          </button>
          <p className="text-[17px] leading-[1.45] text-white">{v.explicacion}</p>
        </div>
      </motion.section>

      <section className="px-5 pt-4">
        <Rotulo className="text-tinta-3">Por qué lo sabemos</Rotulo>
        <ol className="mt-1 divide-y divide-linea/70" aria-label="Pruebas">
          {v.pruebas.map((p, i) => (
            <motion.li
              key={p.texto}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="flex gap-3 py-3"
            >
              <span className={`grid size-9 shrink-0 place-items-center rounded-[10px] ${t.icono}`}>
                <IconoDePrueba icono={p.icono} />
              </span>
              <span className="pt-0.5 text-[16.5px] leading-snug">{p.texto}</span>
            </motion.li>
          ))}
        </ol>
      </section>

      <div className="mt-auto flex flex-col gap-2 px-4 pb-2 pt-3">
        {pago && v.riesgo !== 'verde' && (
          <Boton variante="exito" onClick={cancelar}>
            No pagar · cancelar US${pago.montoUSD}
          </Boton>
        )}
        {puedePreguntar && <Boton variante={pago ? 'secundario' : 'primario'} onClick={preguntarClave}>Pregúntale algo que solo {nombre} sabe</Boton>}
        {v.acciones.includes('llamar_verificado') && (
          <Boton variante={puedePreguntar || pago ? 'secundario' : 'primario'} onClick={() => llamar()} icono={<Phone className="size-[18px]" aria-hidden />}>
            {etiquetaLlamar(contacto)}
          </Boton>
        )}
        {v.acciones.includes('pagar') && (
          <Boton variante="exito" onClick={pagar}>
            Pagar US${v.montoUSD}
            {v.extraccion.cuenta_destino ? ` a ${v.extraccion.cuenta_destino}` : ''}
          </Boton>
        )}
        {v.acciones.includes('listo') && (
          <Boton variante={v.acciones.includes('pagar') ? 'texto' : 'exito'} onClick={volver}>
            {v.acciones.includes('pagar') ? 'Ahora no' : 'Listo, gracias'}
          </Boton>
        )}
        {v.acciones.includes('pagar_igual') && (
          <Boton variante="texto" onClick={pagarIgual}>
            Pagar igual
          </Boton>
        )}
        <p className="pb-1 text-center font-mono text-[10.5px] uppercase tracking-wide text-tinta-3">
          {v.fuente === 'vivo' && v.modelo ? `${FUENTE.vivo} · ${v.modelo}` : FUENTE[v.fuente]}
          {v.ms > 0 && ` · ${(v.ms / 1000).toFixed(1)} s`} · las reglas deciden
        </p>
      </div>
    </div>
  );
}
