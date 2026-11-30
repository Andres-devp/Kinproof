'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { ChevronLeft, Copy, Image as ImageIcon, Info, Share2, Wallet } from 'lucide-react';
import { GRAFO } from '@/lib/familia';
import { duenoDelNumero } from '@/lib/reglas';
import { useDemo } from '@/lib/store';
import { desbloquearVoz } from '@/lib/voz';

/**
 * App de mensajería genérica del teléfono de Rosa (no es Belo).
 * Aquí escribe el estafador. Belo no lee este chat: Rosa puede compartir una captura con Belo,
 * o abrir Belo para pagar, y ahí es donde Kinproof actúa.
 */
export function MensajesApp() {
  const mensaje = useDemo((s) => s.mensaje);
  const compartir = useDemo((s) => s.compartirConBelo);
  const [hoja, setHoja] = useState(false);
  const conocido = mensaje ? duenoDelNumero(mensaje.remitente, GRAFO) : undefined;

  return (
    <div className="relative flex h-full flex-col bg-white">
      {/* Cabecera del chat */}
      <div className="flex shrink-0 items-center gap-2 border-b border-linea/70 px-2 py-2">
        <ChevronLeft className="size-6 text-tinta-2" aria-hidden />
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-[17px] font-bold ${
            conocido ? 'bg-tinta text-white' : 'bg-papel-2 text-tinta-2'
          }`}
          aria-hidden
        >
          {mensaje ? (conocido ? conocido.nombre[0] : '?') : ''}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold">{mensaje?.nombreChat ?? 'Mensajes'}</p>
          {mensaje && (
            <p className={`text-[13px] font-medium ${conocido ? 'text-tinta-2' : 'text-ambar'}`}>{conocido ? 'en línea' : 'No está en tus contactos'}</p>
          )}
        </div>
        {mensaje && (
          <button
            type="button"
            onClick={() => setHoja(true)}
            className="relative grid size-10 place-items-center rounded-full text-tinta hover:bg-papel-2"
            aria-label="Compartir captura"
          >
            <Share2 className="size-5" />
          </button>
        )}
      </div>

      {/* Conversación */}
      <div className="fondo-chat flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-4 no-scrollbar">
        {mensaje ? (
          <>
            <span className="mx-auto rounded-md bg-white/80 px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wide text-tinta-2">Hoy</span>
            {!conocido && (
              <p className="mx-auto flex max-w-[92%] items-start gap-1.5 rounded-lg bg-[#fff6dc] px-3 py-2 text-[13px] leading-snug text-[#6b5313]">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Este número te escribe por primera vez.
              </p>
            )}
            <motion.div
              key={mensaje.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
              className="relative max-w-[90%] rounded-[14px] rounded-tl-[4px] bg-white px-3.5 pb-2 pt-2.5 shadow-[0_1px_0_rgb(0_0_0/0.08)]"
            >
              {mensaje.imagenDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mensaje.imagenDataUrl} alt="Captura enviada" className="mb-2 max-h-40 rounded-lg object-cover" />
              )}
              <p className="text-[17px] leading-[1.45]">{mensaje.texto}</p>
              <p className="mt-1 text-right font-mono text-[10.5px] text-tinta-3">{mensaje.hora}</p>
            </motion.div>
          </>
        ) : (
          <p className="m-auto text-center text-tinta-2">No tienes mensajes nuevos.</p>
        )}
      </div>

      {/* Barra de escribir (decorativa) */}
      <div className="flex shrink-0 items-center gap-2 border-t border-linea/70 bg-white px-3 py-2.5">
        <span className="flex-1 rounded-full bg-papel-2 px-4 py-2 text-[15px] text-tinta-3">Mensaje</span>
      </div>

      {/* Hoja de compartir del sistema */}
      <AnimatePresence>
        {hoja && (
          <motion.div className="absolute inset-0 z-20 flex flex-col justify-end bg-black/35" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setHoja(false)}>
            <motion.div
              initial={{ y: 200 }}
              animate={{ y: 0 }}
              exit={{ y: 200 }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              className="rounded-t-[22px] bg-white px-4 pb-5 pt-3"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-linea" aria-hidden />
              <p className="text-[14px] font-bold">Compartir captura del chat</p>
              <p className="text-[12.5px] text-tinta-2">Así Belo puede revisarlo. Belo no lee tus chats por su cuenta.</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[12.5px]">
                <button
                  type="button"
                  onClick={() => {
                    setHoja(false);
                    desbloquearVoz();
                    compartir();
                  }}
                  className="flex flex-col items-center gap-1.5 rounded-[14px] bg-cobalto-claro p-2 font-bold"
                >
                  <span className="grid size-11 place-items-center rounded-[12px] bg-cobalto text-white">
                    <Wallet className="size-5" aria-hidden />
                  </span>
                  Belo
                  <span className="-mt-1 text-[11px] font-medium text-cobalto">¿Eres tú?</span>
                </button>
                <span className="flex flex-col items-center gap-1.5 p-2 text-tinta-3">
                  <span className="grid size-11 place-items-center rounded-[12px] bg-papel-2">
                    <ImageIcon className="size-5" aria-hidden />
                  </span>
                  Fotos
                </span>
                <span className="flex flex-col items-center gap-1.5 p-2 text-tinta-3">
                  <span className="grid size-11 place-items-center rounded-[12px] bg-papel-2">
                    <Copy className="size-5" aria-hidden />
                  </span>
                  Copiar
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
