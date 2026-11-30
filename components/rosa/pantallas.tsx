'use client';

import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Check, ChevronLeft, Image as ImageIcon, Info, Loader2, Send, ShieldCheck } from 'lucide-react';
import { LogoMark } from '@/components/logo';
import { Boton, Rotulo } from '@/components/ui';
import { GRAFO, familiarPorId, guardian, primerNombre } from '@/lib/familia';
import { FRASES } from '@/lib/frases';
import { useDemo } from '@/lib/store';
import { desbloquearVoz, hablar } from '@/lib/voz';

export function Inicio() {
  const abrirEnviar = useDemo((s) => s.abrirEnviar);
  const abrirProbar = useDemo((s) => s.abrirProbar);
  const g = guardian();
  const reglas = GRAFO.reglasAceptadas;
  const ultimos = GRAFO.movimientos.slice(0, 3);
  const [ahora] = useState(() => Date.now());

  return (
    <div className="flex min-h-full flex-1 flex-col gap-4 px-4 pb-4 pt-4">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={abrirEnviar}
          className="flex min-h-[92px] flex-col justify-between rounded-[16px] bg-tinta p-3.5 text-left text-white transition active:scale-[0.985]"
        >
          <Send className="size-5" aria-hidden />
          <span className="font-display text-[20px] font-extrabold leading-none">Enviar plata</span>
        </button>
        <button
          type="button"
          onClick={() => {
            desbloquearVoz();
            abrirProbar();
          }}
          className="flex min-h-[92px] flex-col justify-between rounded-[16px] border border-tinta/15 p-3.5 text-left transition active:scale-[0.985]"
        >
          <LogoMark className="size-6" />
          <span>
            <span className="block font-display text-[20px] font-extrabold leading-none">¿Eres tú?</span>
            <span className="mt-1 block text-[12px] text-tinta-2">Revisar un mensaje</span>
          </span>
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-[14px] bg-verde-claro px-3.5 py-3">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-verde" aria-hidden />
        <p className="text-[14.5px] leading-snug">
          <strong>Kinproof activo.</strong> Si le pagas más de US${reglas.pausaBeneficiarioNuevoUSD} a una cuenta nueva, primero lo revisamos con tu familia y
          le avisamos a {primerNombre(g)}.
        </p>
      </div>

      <section>
        <Rotulo className="text-tinta-3">Lo último</Rotulo>
        <ul className="mt-1 divide-y divide-linea/70">
          {ultimos.map((m, i) => {
            const f = familiarPorId(m.de);
            const dias = Math.max(1, Math.round((ahora - +new Date(m.fecha)) / 864e5));
            return (
              <li key={i} className="flex items-center gap-3 py-2.5">
                <span className="grid size-9 place-items-center rounded-full bg-papel-2 font-bold">{f?.nombre[0]}</span>
                <span className="flex-1">
                  <span className="block text-[15px] font-bold">{primerNombre(f)} te envió</span>
                  <span className="block text-[12.5px] text-tinta-2">hace {dias} días{m.nota ? ` · ${m.nota}` : ''}</span>
                </span>
                <span className="font-bold tabular-nums text-verde">+US${m.montoUSD}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

/** Formulario de envío de Belo. Rosa copió los datos del mensaje; Kinproof actúa al tocar "Enviar". */
export function Enviar() {
  const pago = useDemo((s) => s.pago);
  const confirmar = useDemo((s) => s.confirmarEnvio);
  const volver = useDemo((s) => s.volverInicio);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex items-center gap-2 border-b border-linea/70 px-3 py-2.5">
        <button type="button" onClick={volver} className="grid size-9 place-items-center rounded-full hover:bg-papel-2" aria-label="Volver">
          <ChevronLeft className="size-5" />
        </button>
        <p className="text-[17px] font-bold">Enviar plata</p>
      </div>
      {pago ? (
        <>
          <div className="px-5 pt-5">
            <Rotulo className="text-tinta-3">Pago móvil</Rotulo>
            <dl className="mt-2 divide-y divide-linea/70 border-y border-linea/70 text-[17px]">
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-tinta-2">Para</dt>
                <dd className="text-right font-mono font-bold">{pago.cuenta}</dd>
              </div>
              {pago.banco && (
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-tinta-2">Banco</dt>
                  <dd className="text-right font-bold">{pago.banco}</dd>
                </div>
              )}
              <div className="flex justify-between py-3">
                <dt className="text-tinta-2">Monto</dt>
                <dd className="font-display text-[26px] font-extrabold tabular-nums leading-none">US${pago.montoUSD}</dd>
              </div>
            </dl>
            {pago.desdeMensaje && (
              <p className="mt-3 flex items-start gap-1.5 text-[13px] text-tinta-2">
                <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Rosa copió estos datos del mensaje que le llegó.
              </p>
            )}
          </div>
          <div className="mt-auto px-4 pb-3 pt-4">
            <Boton onClick={confirmar}>Enviar US${pago.montoUSD}</Boton>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center text-tinta-2">
          <p>En la demo, los datos del pago salen del mensaje del chat. Este mensaje no pide plata.</p>
          <Boton variante="secundario" onClick={volver}>
            Volver
          </Boton>
        </div>
      )}
    </div>
  );
}

/** Kinproof frena el pago: cuenta nueva y monto alto. Pide la captura del chat que originó el pedido. */
export function Revision() {
  const pago = useDemo((s) => s.pago);
  const mensaje = useDemo((s) => s.mensaje);
  const analizar = useDemo((s) => s.analizar);
  const sinMensaje = useDemo((s) => s.pagoSinMensaje);
  if (!pago) return null;

  return (
    <div className="flex flex-1 flex-col">
      <div className="bg-cobalto px-5 pb-5 pt-5 text-white">
        <div className="flex items-center gap-2">
          <LogoMark className="size-7" invertida />
          <Rotulo className="text-white/80">Kinproof · antes de pagar</Rotulo>
        </div>
        <h2 className="mt-3 font-display text-[36px] font-extrabold leading-[0.95] tracking-[-0.02em]">Un momento, Rosa</h2>
        <p className="mt-3 text-[17px] leading-snug text-white/90">
          Es la <strong className="text-white">primera vez</strong> que le pagas a <span className="font-mono">{pago.cuenta}</span>. La plata todavía no ha salido.
        </p>
      </div>
      <div className="px-5 pt-5">
        <p className="text-[19px] font-bold leading-snug">¿Alguien te pidió esta plata por mensaje o por llamada?</p>
        {mensaje && (
          <div className="mt-3 flex gap-3 rounded-[14px] border border-linea p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-papel-2">
              <ImageIcon className="size-5 text-tinta-2" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-tinta-3">Captura del chat · {mensaje.nombreChat}</p>
              <p className="line-clamp-2 text-[14px] leading-snug">{mensaje.texto}</p>
            </div>
          </div>
        )}
      </div>
      <div className="mt-auto flex flex-col gap-2 px-4 pb-3 pt-4">
        <Boton
          onClick={() => {
            desbloquearVoz();
            void analizar();
          }}
          icono={<ImageIcon className="size-[18px]" aria-hidden />}
        >
          Sí, revisar la captura
        </Boton>
        <Boton variante="texto" onClick={sinMensaje}>
          No, es un pago mío
        </Boton>
      </div>
    </div>
  );
}

const PASOS = [
  { rotulo: 'Número', texto: '¿Es el número de tu familia?' },
  { rotulo: 'Envíos', texto: '¿Te han mandado plata antes?' },
  { rotulo: 'Cuenta', texto: '¿Es una de tus cuentas de siempre?' },
];

export function Analizando() {
  const [paso, setPaso] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setPaso((p) => Math.min(PASOS.length, p + 1)), 320);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-1 flex-col justify-center gap-7 px-6 pb-10" role="status" aria-live="polite">
      <div>
        <Rotulo className="text-tinta-3">Kinproof</Rotulo>
        <p className="mt-2 font-display text-[32px] font-extrabold leading-[1.02] tracking-[-0.02em]">Revisando con tu familia…</p>
      </div>
      <ol className="divide-y divide-linea/70 border-y border-linea/70">
        {PASOS.map((p, i) => {
          const hecho = i < paso;
          return (
            <li key={p.rotulo} className="flex items-center gap-3 py-3.5">
              <span className={`grid size-7 shrink-0 place-items-center rounded-full ${hecho ? 'bg-tinta text-white' : 'bg-papel-2 text-tinta-3'}`}>
                {hecho ? <Check className="size-4" strokeWidth={3} aria-hidden /> : <Loader2 className="size-4 animate-spin" aria-hidden />}
              </span>
              <span className="flex-1">
                <Rotulo className="text-tinta-3">{p.rotulo}</Rotulo>
                <span className={`block text-[17px] ${hecho ? 'text-tinta' : 'text-tinta-3'}`}>{p.texto}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Bloqueado() {
  const cierre = useDemo((s) => s.cierre);
  const volver = useDemo((s) => s.volverInicio);
  const monto = cierre?.montoUSD ?? 0;
  const porFamilia = cierre?.por === 'familia';
  const quien = cierre?.quien ?? primerNombre(guardian());
  const porLlamada = cierre?.via === 'llamada';
  const g = primerNombre(guardian());
  useEffect(() => {
    if (monto && porFamilia) hablar(FRASES.bloqueado(monto, quien));
    else if (monto) hablar(FRASES.cancelado(monto));
    else hablar(FRASES.avisoGuardian(quien));
  }, [monto, porFamilia, quien]);
  const como = porLlamada ? `${quien} te lo confirmó por teléfono, a su número de confianza` : `${quien} confirmó desde su teléfono`;
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center bg-verde px-6 py-8 text-white">
        <motion.span
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 14 }}
          className="grid size-16 place-items-center rounded-2xl bg-white text-verde"
        >
          <ShieldCheck className="size-9" strokeWidth={2.2} aria-hidden />
        </motion.span>
        <Rotulo className="mt-6 text-white/70">{monto ? 'Pago bloqueado' : `${quien} te avisó`}</Rotulo>
        <h2 className="mt-1 font-display text-[44px] font-extrabold leading-[0.95] tracking-[-0.03em]">
          {monto ? `Protegiste US$${monto}` : 'Era una estafa'}
        </h2>
        <p className="mt-4 text-[18px] leading-relaxed text-white/90">
          {monto ? (
            <>
              Casi <strong>2 meses de remesa</strong>.{' '}
              {porFamilia ? `${como}: era una estafa.` : 'Cancelaste el pago a tiempo.'} La plata nunca salió de tu cuenta.
            </>
          ) : (
            <>
              {como} que <strong>{quien === g ? 'él no te escribió' : 'ese mensaje no era de la familia'}</strong>. No le mandes nada a ese número.
            </>
          )}
        </p>
      </div>
      <div className="p-4">
        <Boton onClick={volver}>Volver al inicio</Boton>
      </div>
    </div>
  );
}

export function Pagado() {
  const v = useDemo((s) => s.veredicto);
  const pausa = useDemo((s) => s.pausa);
  const pago = useDemo((s) => s.pago);
  const libre = useDemo((s) => s.pagoLibre);
  const volver = useDemo((s) => s.volverInicio);
  const monto = pausa?.montoUSD ?? pago?.montoUSD ?? v?.montoUSD ?? 0;
  const destino = pago?.cuenta ?? v?.extraccion.cuenta_destino ?? 'la cuenta';
  const seguro = libre || v?.riesgo === 'verde';
  return (
    <div className="flex flex-1 flex-col justify-between">
      <div className="px-6 pt-10">
        <span className={`grid size-14 place-items-center rounded-2xl ${seguro ? 'bg-verde text-white' : 'bg-papel-2 text-tinta'}`}>
          <Check className="size-8" strokeWidth={2.6} aria-hidden />
        </span>
        <Rotulo className="mt-6 text-tinta-3">Pago móvil</Rotulo>
        <h2 className="mt-1 font-display text-[40px] font-extrabold leading-none tracking-[-0.02em]">Pago enviado</h2>
        <dl className="mt-6 divide-y divide-linea/70 border-y border-linea/70 text-[17px]">
          <div className="flex justify-between py-3">
            <dt className="text-tinta-2">Monto</dt>
            <dd className="font-bold tabular-nums">US${monto}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-tinta-2">Para</dt>
            <dd className="text-right font-bold">{destino}</dd>
          </div>
        </dl>
        {libre && (
          <p className="mt-4 flex items-start gap-2 rounded-[12px] bg-verde-claro px-3.5 py-3 text-[15px] leading-snug">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-verde" aria-hidden />
            Es una de tus cuentas de siempre: Kinproof no te frenó.
          </p>
        )}
        {!seguro && <p className="mt-4 text-[16px] text-tinta-2">Fue tu decisión. Si algo no te cuadra, llama a Carlos a su número de siempre.</p>}
      </div>
      <div className="p-4">
        <Boton onClick={volver}>Listo</Boton>
      </div>
    </div>
  );
}
