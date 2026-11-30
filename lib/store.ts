'use client';

import { toast } from 'sonner';
import { create } from 'zustand';
import { ESCENARIOS, type EscenarioId, veredictoCacheado } from './escenarios';
import { GRAFO, familiarPorId, guardian, primerNombre } from './familia';
import { esCuentaConocida, plano } from './reglas';
import type { Prueba, Veredicto } from './types';

export type PantallaRosa = 'inicio' | 'enviar' | 'revision' | 'analizando' | 'veredicto' | 'clave' | 'pausa' | 'bloqueado' | 'pagado' | 'probar';

/** Apps del teléfono de Rosa: el chat (donde escribe el estafador) y Belo (donde está la plata). */
export type AppRosa = 'mensajes' | 'belo';

/** Pago que Rosa está armando en Belo. Kinproof lo revisa ANTES de que salga la plata. */
export interface PagoBorrador {
  montoUSD: number;
  cuenta: string;
  banco?: string;
  cuentaConocida: boolean;
  /** Datos que Rosa copió del mensaje del chat. */
  desdeMensaje: boolean;
}

export interface Cierre {
  montoUSD: number;
  por: 'carlos' | 'rosa';
}

export interface MensajeChat {
  id: string;
  escenario?: EscenarioId;
  remitente: string;
  nombreChat: string;
  texto: string;
  hora: string;
  imagenDataUrl?: string;
}

export interface Pausa {
  id: string;
  montoUSD: number;
  cuenta: string;
  inicio: number;
  estado: 'esperando' | 'segunda_confirmacion' | 'bloqueado' | 'aprobado';
}

export interface Alerta {
  id: string;
  tipo: 'suplantacion' | 'pausa' | 'clave' | 'info' | 'bloqueo';
  titulo: string;
  texto: string;
  ts: number;
  resuelta?: boolean;
}

export interface ItemFeed {
  id: string;
  icono: string;
  texto: string;
  detalle?: string;
  ts: number;
  tono?: 'verde' | 'rojo' | 'neutro';
}

type EstadoClave = { estado: 'idle' | 'esperando' | 'fallo' | 'acierto'; pregunta: string; respuesta?: string };

interface DemoState {
  appRosa: AppRosa;
  pago: PagoBorrador | null;
  cierre: Cierre | null;
  /** Último pago que pasó sin frenos por ir a una cuenta de siempre. */
  pagoLibre: boolean;
  mensaje: MensajeChat | null;
  pantallaRosa: PantallaRosa;
  veredicto: Veredicto | null;
  error: string | null;
  llamada: 'ninguna' | 'entrante' | 'activa';
  llamadaInicio: number | null;
  intervencion: boolean;
  intervencionVista: boolean;
  clave: EstadoClave;
  pausa: Pausa | null;
  alertasCarlos: Alerta[];
  vibrarCarlos: number;
  feedCarlos: ItemFeed[];
  saldoRosaUSD: number;
  saldoCarlosUSD: number;
  protegidoUSD: number;
  modoVivo: boolean;
  tabMovil: 'rosa' | 'carlos';
  sinLeerCarlos: number;
  sinLeerRosa: number;

  recibirMensaje: (id: EscenarioId) => void;
  abrirApp: (app: AppRosa) => void;
  abrirEnviar: () => void;
  confirmarEnvio: () => void;
  pagoSinMensaje: () => void;
  compartirConBelo: () => void;
  cancelarPago: () => void;
  analizar: () => Promise<void>;
  analizarPropio: (p: { texto: string; remitente?: string; imagenDataUrl?: string }) => Promise<void>;
  abrirProbar: () => void;
  preguntarClave: () => void;
  pagar: () => void;
  pagarIgual: () => void;
  llamarVerificado: () => void;
  saltarEspera: () => void;
  segundaConfirmacion: (pagar: boolean) => void;
  carlosResponde: (decision: 'no_soy_yo' | 'si_soy_yo') => void;
  carlosLlamaAMama: () => void;
  enviarAMama: (montoUSD: number) => void;
  simularLlamada: () => void;
  contestarLlamada: () => void;
  colgar: () => void;
  cerrarIntervencion: () => void;
  volverInicio: () => void;
  setModoVivo: (v: boolean) => void;
  setTab: (t: 'rosa' | 'carlos') => void;
  reiniciar: () => void;
}

const id = () => Math.random().toString(36).slice(2, 9);
const horaAhora = () => new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit', hour12: false });
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

const FEED_INICIAL = (): ItemFeed[] => [
  { id: 'f1', icono: '💸', texto: 'Enviaste US$150 a mamá', detalle: 'Lo del mercado ❤️ · comisión 0%', ts: Date.now() - 2 * 864e5, tono: 'neutro' },
  { id: 'f2', icono: '💸', texto: 'Ana envió US$60 a mamá', detalle: 'Para las medicinas', ts: Date.now() - 9 * 864e5, tono: 'neutro' },
  { id: 'f3', icono: '🛡️', texto: 'Mamá activó la pausa de cuidado', detalle: 'Pagos nuevos > US$50 te esperan hasta 15 min', ts: Date.now() - 20 * 864e5, tono: 'verde' },
];

const INICIAL = () => ({
  appRosa: 'mensajes' as AppRosa,
  pago: null as PagoBorrador | null,
  cierre: null as Cierre | null,
  pagoLibre: false,
  mensaje: mensajeDe('E1'),
  pantallaRosa: 'inicio' as PantallaRosa,
  veredicto: null as Veredicto | null,
  error: null as string | null,
  llamada: 'ninguna' as const,
  llamadaInicio: null as number | null,
  intervencion: false,
  intervencionVista: false,
  clave: { estado: 'idle', pregunta: GRAFO.recuerdos[0].pregunta } as EstadoClave,
  pausa: null as Pausa | null,
  alertasCarlos: [] as Alerta[],
  vibrarCarlos: 0,
  feedCarlos: FEED_INICIAL(),
  saldoRosaUSD: 186.4,
  saldoCarlosUSD: 412.5,
  protegidoUSD: 0,
  sinLeerCarlos: 0,
  sinLeerRosa: 0,
});

function mensajeDe(e: EscenarioId): MensajeChat {
  const s = ESCENARIOS[e];
  return { id: id(), escenario: e, remitente: s.remitente, nombreChat: s.nombreChat, texto: s.texto, hora: s.hora };
}

const IMPOSTOR_GENERICO = 'ay mami no me acuerdo ahorita 😅 mándame eso porfa que es urgente';

async function llamarEscudo(body: object, ms = 12_000): Promise<Veredicto> {
  const res = await fetch('/api/escudo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(ms),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? 'No pude revisar el mensaje');
  return json as Veredicto;
}

export const useDemo = create<DemoState>((set, get) => {
  /** Efectos comunes cuando llega un veredicto: alertar al guardián si alguien lo suplanta. */
  const aplicarVeredicto = (v: Veredicto) => {
    const s = get();
    set({ veredicto: v, pantallaRosa: 'veredicto', error: null });
    if (v.familiarSuplantado) {
      const f = familiarPorId(v.familiarSuplantado);
      const quien = f?.id === guardian().id ? 'ti' : primerNombre(f);
      const alerta: Alerta = {
        id: id(),
        tipo: 'suplantacion',
        titulo: `Alguien se hace pasar por ${quien} con tu mamá`,
        texto: `Desde ${v.extraccion.remitente_numero ?? 'un número desconocido'}${v.extraccion.monto ? ` · pide US$${v.montoUSD || v.extraccion.monto.valor}` : ''}${v.extraccion.cuenta_destino ? ` a ${v.extraccion.cuenta_destino}` : ''}`,
        ts: Date.now(),
      };
      set({
        alertasCarlos: [alerta, ...s.alertasCarlos.filter((a) => a.tipo !== 'suplantacion')],
        vibrarCarlos: Date.now(),
        sinLeerCarlos: s.tabMovil === 'rosa' ? s.sinLeerCarlos + 1 : 0,
        feedCarlos: [{ id: id(), icono: '⚠️', texto: 'Intento de suplantación detectado', detalle: alerta.texto, ts: Date.now(), tono: 'rojo' }, ...s.feedCarlos],
      });
      try {
        navigator.vibrate?.([120, 60, 120]);
      } catch {}
    }
  };

  const sumarPrueba = (p: Prueba) => {
    const v = get().veredicto;
    if (!v) return;
    set({ veredicto: { ...v, pruebas: [p, ...v.pruebas.filter((x) => x.texto !== p.texto)].slice(0, 4) } });
  };

  /** Pausa de cuidado: el pago queda retenido y el guardián recibe la alerta. */
  const iniciarPausa = (montoUSD: number, cuenta: string) => {
    const { alertasCarlos, tabMovil, sinLeerCarlos, feedCarlos } = get();
    const pausa: Pausa = { id: id(), montoUSD, cuenta, inicio: Date.now(), estado: 'esperando' };
    set({
      pausa,
      appRosa: 'belo',
      pantallaRosa: 'pausa',
      alertasCarlos: [
        {
          id: pausa.id,
          tipo: 'pausa',
          titulo: `Mamá quiere pagar US$${montoUSD} a una cuenta nueva`,
          texto: `${cuenta} · no es de nadie de la familia. ¿Eres tú quien se lo pidió?`,
          ts: Date.now(),
        },
        ...alertasCarlos.map((a) => (a.tipo === 'suplantacion' ? { ...a, resuelta: true } : a)),
      ],
      vibrarCarlos: Date.now(),
      sinLeerCarlos: tabMovil === 'rosa' ? sinLeerCarlos + 1 : 0,
      feedCarlos: [{ id: id(), icono: '⏸️', texto: `Pago de US$${montoUSD} en pausa de cuidado`, detalle: cuenta, ts: Date.now(), tono: 'rojo' }, ...feedCarlos],
    });
  };

  return {
    ...INICIAL(),
    modoVivo: false,
    tabMovil: 'rosa',

    recibirMensaje: (e) => {
      const s = get();
      set({
        mensaje: mensajeDe(e),
        appRosa: 'mensajes',
        pago: null,
        cierre: null,
        pagoLibre: false,
        pantallaRosa: 'inicio',
        veredicto: null,
        error: null,
        clave: { estado: 'idle', pregunta: GRAFO.recuerdos[0].pregunta },
        pausa: null,
        intervencion: false,
        intervencionVista: false,
        sinLeerRosa: s.tabMovil === 'carlos' ? s.sinLeerRosa + 1 : 0,
      });
    },

    abrirApp: (app) => set({ appRosa: app }),

    abrirEnviar: () => {
      const { mensaje } = get();
      const e = mensaje?.escenario ? ESCENARIOS[mensaje.escenario] : undefined;
      const x = e?.extraccion;
      const pago: PagoBorrador | null =
        x?.pide_dinero && x.cuenta_destino && x.monto
          ? {
              montoUSD: x.monto.valor,
              cuenta: x.cuenta_destino,
              banco: e?.banco,
              cuentaConocida: esCuentaConocida(x.cuenta_destino, GRAFO),
              desdeMensaje: true,
            }
          : null;
      set({ appRosa: 'belo', pantallaRosa: 'enviar', pago, veredicto: null, pausa: null, cierre: null, error: null });
    },

    confirmarEnvio: () => {
      const { pago, saldoRosaUSD } = get();
      if (!pago) return;
      const umbral = GRAFO.reglasAceptadas.pausaBeneficiarioNuevoUSD;
      // Cuenta de siempre o monto chico: Kinproof no estorba, el pago sale de una.
      if (pago.cuentaConocida || pago.montoUSD < umbral) {
        set({ pantallaRosa: 'pagado', pagoLibre: true, saldoRosaUSD: Math.max(0, saldoRosaUSD - pago.montoUSD) });
        return;
      }
      // Cuenta nueva y monto alto: Kinproof frena el pago antes de que salga la plata.
      set({ pantallaRosa: 'revision' });
    },

    pagoSinMensaje: () => {
      const { pago } = get();
      if (!pago) return;
      iniciarPausa(pago.montoUSD, pago.cuenta);
    },

    compartirConBelo: () => {
      set({ appRosa: 'belo' });
      void get().analizar();
    },

    cancelarPago: () => {
      const s = get();
      const monto = s.pausa?.montoUSD ?? s.pago?.montoUSD ?? s.veredicto?.montoUSD ?? 0;
      set({
        pausa: s.pausa ? { ...s.pausa, estado: 'bloqueado' } : null,
        pago: null,
        pantallaRosa: 'bloqueado',
        cierre: { montoUSD: monto, por: 'rosa' },
        protegidoUSD: s.protegidoUSD + monto,
        alertasCarlos: s.alertasCarlos.map((a) => ({ ...a, resuelta: true })),
        feedCarlos: monto
          ? [{ id: id(), icono: '🛡️', texto: `Mamá canceló un pago de US$${monto}`, detalle: 'Kinproof le mostró que no eras tú', ts: Date.now(), tono: 'verde' }, ...s.feedCarlos]
          : s.feedCarlos,
      });
    },

    analizar: async () => {
      const { mensaje, modoVivo, llamada } = get();
      if (!mensaje) return;
      const llamadaActiva = llamada === 'activa';
      set({ pantallaRosa: 'analizando', error: null });
      const t0 = Date.now();

      if (mensaje.escenario && !modoVivo) {
        // Caché instantánea; una pausa corta para que se lea "Revisando con tu familia…".
        await esperar(1100);
        aplicarVeredicto({ ...veredictoCacheado(mensaje.escenario, { llamadaActiva }), ms: Date.now() - t0 });
        return;
      }
      try {
        const v = await llamarEscudo({ texto: mensaje.texto, remitente: mensaje.remitente, imagenDataUrl: mensaje.imagenDataUrl, llamadaActiva });
        aplicarVeredicto(v);
      } catch (err) {
        if (mensaje.escenario) {
          aplicarVeredicto({ ...veredictoCacheado(mensaje.escenario, { llamadaActiva }), fuente: 'respaldo', ms: Date.now() - t0 });
        } else {
          set({ pantallaRosa: 'probar', error: (err as Error).message || 'No pude revisar el mensaje. Intenta otra vez.' });
        }
      }
    },

    abrirProbar: () => set({ pantallaRosa: 'probar', error: null }),

    analizarPropio: async ({ texto, remitente, imagenDataUrl }) => {
      set({
        mensaje: {
          id: id(),
          remitente: remitente?.trim() || 'Número desconocido',
          nombreChat: remitente?.trim() || 'Número desconocido',
          texto: texto.trim() || '📷 Captura de pantalla',
          hora: horaAhora(),
          imagenDataUrl,
        },
        clave: { estado: 'idle', pregunta: GRAFO.recuerdos[0].pregunta },
        pausa: null,
        veredicto: null,
      });
      const s = get();
      set({ pantallaRosa: 'analizando', error: null });
      try {
        const v = await llamarEscudo({ texto, remitente: remitente?.trim() || null, imagenDataUrl: imagenDataUrl ?? null, llamadaActiva: s.llamada === 'activa' });
        aplicarVeredicto(v);
      } catch (err) {
        set({ pantallaRosa: 'probar', error: (err as Error).name === 'TimeoutError' ? 'Tardó demasiado. Intenta otra vez 🙏' : (err as Error).message });
      }
    },

    preguntarClave: () => {
      const { mensaje, veredicto } = get();
      const recuerdo = GRAFO.recuerdos[0];
      set({ pantallaRosa: 'clave', clave: { estado: 'esperando', pregunta: recuerdo.pregunta } });
      const respuesta = mensaje?.escenario ? ESCENARIOS[mensaje.escenario].respuestaClave : IMPOSTOR_GENERICO;
      setTimeout(() => {
        const acierto = recuerdo.aliasRespuesta.some((a) => plano(respuesta).includes(plano(a)));
        set({ clave: { estado: acierto ? 'acierto' : 'fallo', pregunta: recuerdo.pregunta, respuesta } });
        const nombre = primerNombre(familiarPorId(veredicto?.familiarSuplantado ?? veredicto?.familiarVerificado)) || 'tu familiar';
        if (!acierto) {
          sumarPrueba({ icono: '🧠', texto: `No supo la respuesta. ${nombre} sí la sabe.`, peso: 12 });
          const s = get();
          set({
            feedCarlos: [{ id: id(), icono: '🧠', texto: 'Mamá hizo la pregunta familiar', detalle: 'El impostor no supo la respuesta', ts: Date.now(), tono: 'rojo' }, ...s.feedCarlos],
          });
        }
      }, 1700);
    },

    pagar: () => {
      const { veredicto, pago, saldoRosaUSD } = get();
      const monto = pago?.montoUSD ?? veredicto?.montoUSD ?? 0;
      set({ pantallaRosa: 'pagado', saldoRosaUSD: Math.max(0, saldoRosaUSD - monto) });
    },

    pagarIgual: () => {
      const { veredicto, pago, llamada, intervencionVista } = get();
      if (!veredicto && !pago) return;
      if (llamada === 'activa' && !intervencionVista) {
        set({ intervencion: true });
        return;
      }
      if (veredicto && !veredicto.requierePausa && !pago) {
        get().pagar();
        return;
      }
      const monto = pago?.montoUSD ?? veredicto?.montoUSD ?? 0;
      const cuenta = pago?.cuenta ?? veredicto?.extraccion.cuenta_destino ?? 'cuenta nueva';
      iniciarPausa(monto, cuenta);
    },

    llamarVerificado: () => {
      const g = guardian();
      toast(`📞 Llamando a ${primerNombre(g)} a su número verificado`, { description: g.telefonos[0].numero });
      const s = get();
      set({ feedCarlos: [{ id: id(), icono: '📞', texto: 'Mamá te llamó a tu número verificado', ts: Date.now(), tono: 'neutro' }, ...s.feedCarlos] });
    },

    saltarEspera: () => {
      const p = get().pausa;
      if (p && p.estado === 'esperando') set({ pausa: { ...p, estado: 'segunda_confirmacion' } });
    },

    segundaConfirmacion: (pagar) => {
      const p = get().pausa;
      if (!p) return;
      if (pagar) {
        set({ pausa: { ...p, estado: 'aprobado' }, pantallaRosa: 'pagado', saldoRosaUSD: Math.max(0, get().saldoRosaUSD - p.montoUSD) });
      } else {
        const s = get();
        set({ pausa: { ...p, estado: 'bloqueado' }, pago: null, pantallaRosa: 'bloqueado', cierre: { montoUSD: p.montoUSD, por: 'rosa' }, protegidoUSD: s.protegidoUSD + p.montoUSD });
      }
    },

    carlosResponde: (decision) => {
      const s = get();
      const p = s.pausa && (s.pausa.estado === 'esperando' || s.pausa.estado === 'segunda_confirmacion') ? s.pausa : null;
      const alertas = s.alertasCarlos.map((a) => (a.tipo === 'pausa' || a.tipo === 'suplantacion' ? { ...a, resuelta: true } : a));
      const sinLeerRosa = s.tabMovil === 'carlos' ? s.sinLeerRosa + 1 : 0;
      // Plata en juego: la pausa activa o el pago que Rosa está armando en Belo.
      const monto = p?.montoUSD ?? s.pago?.montoUSD ?? 0;

      if (decision === 'no_soy_yo') {
        // Siempre se refleja en el teléfono de Rosa, esté en la pantalla que esté.
        set({
          pausa: p ? { ...p, estado: 'bloqueado' } : s.pausa,
          pago: null,
          appRosa: 'belo',
          pantallaRosa: 'bloqueado',
          cierre: { montoUSD: monto, por: 'carlos' },
          protegidoUSD: s.protegidoUSD + monto,
          alertasCarlos: alertas,
          sinLeerRosa,
          feedCarlos: [
            monto
              ? { id: id(), icono: '🛡️', texto: `Bloqueaste un pago de US$${monto}`, detalle: 'Mamá está protegida', ts: Date.now(), tono: 'verde' as const }
              : { id: id(), icono: '🛡️', texto: 'Le avisaste a mamá que no eres tú', detalle: 'Mamá está protegida', ts: Date.now(), tono: 'verde' as const },
            ...s.feedCarlos,
          ],
        });
        if (monto) toast.success(`🛡️ Rosa acaba de proteger US$${monto}`, { description: 'Casi 2 meses de remesa.' });
        else toast('Le avisamos a mamá: no eres tú');
        return;
      }

      if (monto) {
        set({
          pausa: p ? { ...p, estado: 'aprobado' } : s.pausa,
          appRosa: 'belo',
          pantallaRosa: 'pagado',
          saldoRosaUSD: Math.max(0, s.saldoRosaUSD - monto),
          alertasCarlos: alertas,
          sinLeerRosa,
        });
        toast('Confirmaste el pago de mamá');
      } else {
        set({ alertasCarlos: alertas });
      }
    },

    carlosLlamaAMama: () => {
      toast('📞 Llamando a mamá…', { description: GRAFO.titular.telefonos[0].numero });
    },

    enviarAMama: (montoUSD) => {
      const s = get();
      set({
        saldoCarlosUSD: Math.max(0, s.saldoCarlosUSD - montoUSD),
        saldoRosaUSD: s.saldoRosaUSD + montoUSD,
        feedCarlos: [{ id: id(), icono: '💸', texto: `Enviaste US$${montoUSD} a mamá`, detalle: 'Llegó al instante · comisión 0%', ts: Date.now(), tono: 'verde' }, ...s.feedCarlos],
        sinLeerRosa: s.tabMovil === 'carlos' ? s.sinLeerRosa + 1 : 0,
      });
      toast.success(`Mamá recibió US$${montoUSD}`, { description: 'Al instante y sin comisión.' });
    },

    simularLlamada: () => {
      const s = get();
      set({ llamada: 'entrante', sinLeerRosa: s.tabMovil === 'carlos' ? s.sinLeerRosa + 1 : 0 });
    },

    contestarLlamada: () => {
      set({ llamada: 'activa', llamadaInicio: Date.now() });
      // Mientras habla, "Carlos" le manda el número para el pago móvil.
      setTimeout(() => {
        if (get().llamada === 'activa') get().recibirMensaje('E1');
      }, 1200);
    },

    colgar: () => set({ llamada: 'ninguna', llamadaInicio: null, intervencion: false, intervencionVista: false }),

    cerrarIntervencion: () => {
      set({ intervencion: false, intervencionVista: true });
      get().pagarIgual();
    },

    volverInicio: () => set({ pantallaRosa: 'inicio', pago: null, cierre: null, veredicto: null, clave: { estado: 'idle', pregunta: GRAFO.recuerdos[0].pregunta }, error: null }),

    setModoVivo: (v) => set({ modoVivo: v }),

    setTab: (t) => set(t === 'rosa' ? { tabMovil: t, sinLeerRosa: 0 } : { tabMovil: t, sinLeerCarlos: 0 }),

    reiniciar: () => set({ ...INICIAL(), tabMovil: get().tabMovil }),
  };
});
