'use client';

import { motion } from 'motion/react';
import { useEffect } from 'react';
import { Check, KeyRound, X } from 'lucide-react';
import { Boton, Rotulo } from '@/components/ui';
import { familiarPorId, guardian, primerNombre } from '@/lib/familia';
import { FRASES } from '@/lib/frases';
import { etiquetaLlamar, useContactoParaLlamar, useDemo } from '@/lib/store';
import { hablar } from '@/lib/voz';

/** "Pregúntale algo que solo Carlos sabe": la IA puede clonar la voz, pero no los recuerdos. */
export function ClaveFamiliar() {
  const clave = useDemo((s) => s.clave);
  const mensaje = useDemo((s) => s.mensaje);
  const v = useDemo((s) => s.veredicto);
  const pagarIgual = useDemo((s) => s.pagarIgual);
  const pago = useDemo((s) => s.pago);
  const cancelar = useDemo((s) => s.cancelarPago);
  const llamar = useDemo((s) => s.llamarVerificado);
  const contacto = useContactoParaLlamar();
  const verVeredicto = () => useDemo.setState({ pantallaRosa: 'veredicto' });
  const nombre = primerNombre(familiarPorId(v?.familiarSuplantado ?? v?.familiarVerificado)) || primerNombre(guardian());

  useEffect(() => {
    if (clave.estado === 'fallo') hablar(FRASES.claveFallo(nombre));
    if (clave.estado === 'acierto') hablar(FRASES.claveAcierto(nombre));
  }, [clave.estado, nombre]);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-linea/70 px-4 py-2.5">
        <KeyRound className="size-4 text-cobalto" aria-hidden />
        <p className="text-[15px] font-bold">Pregunta de familia</p>
        <span className="ml-auto truncate font-mono text-[11px] text-tinta-3">{mensaje?.nombreChat}</span>
      </div>

      <div className="fondo-chat flex flex-col gap-2.5 px-3 py-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="ml-auto max-w-[85%] rounded-[14px] rounded-tr-[4px] bg-burbuja-mia px-3.5 pb-1.5 pt-2.5"
        >
          <p className="text-[17.5px] leading-[1.4]">{clave.pregunta}</p>
          <p className="mt-0.5 text-right font-mono text-[10px] text-tinta-3">enviada por Kinproof ✓✓</p>
        </motion.div>
        {clave.estado === 'esperando' ? (
          <div className="flex w-[68px] items-center justify-center gap-1 rounded-[14px] rounded-tl-[4px] bg-white py-3.5" aria-label="Escribiendo">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="size-1.5 rounded-full bg-tinta-3"
                animate={{ y: [0, -3, 0] }}
                transition={{ repeat: Infinity, duration: 0.75, delay: i * 0.12 }}
              />
            ))}
          </div>
        ) : (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-[85%] rounded-[14px] rounded-tl-[4px] bg-white px-3.5 py-2.5 text-[17.5px] leading-[1.4]"
          >
            {clave.respuesta}
          </motion.p>
        )}
      </div>

      {clave.estado === 'fallo' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 border-b border-linea/70 px-5 py-4" role="alert">
          <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-rojo text-white">
            <X className="size-6" strokeWidth={3} aria-hidden />
          </span>
          <div>
            <Rotulo className="text-rojo">No supo la respuesta</Rotulo>
            <p className="mt-0.5 text-[17px] leading-snug">
              {nombre} sí la sabe. La IA puede copiar una voz, <strong>pero no los recuerdos de tu familia.</strong>
            </p>
          </div>
        </motion.div>
      )}
      {clave.estado === 'acierto' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 border-b border-linea/70 px-5 py-4" role="status">
          <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-verde text-white">
            <Check className="size-6" strokeWidth={3} aria-hidden />
          </span>
          <p className="text-[18px] font-bold">Respondió bien: es {nombre}.</p>
        </motion.div>
      )}

      {clave.estado !== 'esperando' && (
        <div className="mt-auto flex flex-col gap-2 px-4 pb-3 pt-4">
          {pago && clave.estado === 'fallo' && (
            <Boton variante="exito" onClick={cancelar}>
              No pagar · cancelar US${pago.montoUSD}
            </Boton>
          )}
          <Boton variante={pago && clave.estado === 'fallo' ? 'secundario' : 'primario'} onClick={() => llamar()}>{etiquetaLlamar(contacto)}</Boton>
          <Boton variante="secundario" onClick={verVeredicto}>
            Ver las pruebas
          </Boton>
          {v?.acciones.includes('pagar_igual') && (
            <Boton variante="texto" onClick={pagarIgual}>
              Pagar igual
            </Boton>
          )}
        </div>
      )}
    </div>
  );
}
