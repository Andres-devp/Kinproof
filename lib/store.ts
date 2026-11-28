'use client';

import { toast } from 'sonner';
import { create } from 'zustand';
import { ESCENARIOS, type EscenarioId, veredictoCacheado } from './escenarios';
import { GRAFO, familiarPorId, guardian, primerNombre } from './familia';
import { plano } from './reglas';
import type { Prueba, Veredicto } from './types';

export type PantallaRosa = 'inicio' | 'analizando' | 'veredicto' | 'clave' | 'pausa' | 'bloqueado' | 'pagado' | 'probar';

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

  return {
    ...INICIAL(),
    modoVivo: false,
    tabMovil: 'rosa',

    recibirMensaje: (e) => {
      const s = get();
      set({
        mensaje: mensajeDe(e),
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
      const { veredicto, saldoRosaUSD } = get();
      const monto = veredicto?.montoUSD ?? 0;
      set({ pantallaRosa: 'pagado', saldoRosaUSD: Math.max(0, saldoRosaUSD - monto) });
    },

    pagarIgual: () => {
      const { veredicto, llamada, intervencionVista, alertasCarlos, tabMovil, sinLeerCarlos, feedCarlos } = get();
      if (!veredicto) return;
      if (llamada === 'activa' && !intervencionVista) {
        set({ intervencion: true });
        return;
      }
      if (!veredicto.requierePausa) {
        get().pagar();
        return;
      }
      const cuenta = veredicto.extraccion.cuenta_destino ?? 'cuenta nueva';
      const pausa: Pausa = { id: id(), montoUSD: veredicto.montoUSD, cuenta, inicio: Date.now(), estado: 'esperando' };
      set({
        pausa,
        pantallaRosa: 'pausa',
        alertasCarlos: [
          {
            id: pausa.id,
            tipo: 'pausa',
            titulo: `Mamá quiere pagar US$${pausa.montoUSD} a una cuenta nueva`,
            texto: `${cuenta} · no es de nadie de la familia. ¿Eres tú quien se lo pidió?`,
            ts: Date.now(),
          },
          ...alertasCarlos,
        ],
        vibrarCarlos: Date.now(),
        sinLeerCarlos: tabMovil === 'rosa' ? sinLeerCarlos + 1 : 0,
        feedCarlos: [{ id: id(), icono: '⏸️', texto: `Pago de US$${pausa.montoUSD} en pausa de cuidado`, detalle: cuenta, ts: Date.now(), tono: 'rojo' }, ...feedCarlos],
      });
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
        set({ pausa: { ...p, estado: 'bloqueado' }, pantallaRosa: 'bloqueado', protegidoUSD: s.protegidoUSD + p.montoUSD });
      }
    },

    carlosResponde: (decision) => {
      const s = get();
      const p = s.pausa;
      const alertas = s.alertasCarlos.map((a) => (a.tipo === 'pausa' || a.tipo === 'suplantacion' ? { ...a, resuelta: true } : a));
      if (decision === 'no_soy_yo') {
        if (p && (p.estado === 'esperando' || p.estado === 'segunda_confirmacion')) {
          set({
            pausa: { ...p, estado: 'bloqueado' },
            pantallaRosa: 'bloqueado',
            protegidoUSD: s.protegidoUSD + p.montoUSD,
            alertasCarlos: alertas,
            sinLeerRosa: s.tabMovil === 'carlos' ? s.sinLeerRosa + 1 : 0,
            feedCarlos: [{ id: id(), icono: '🛡️', texto: `Bloqueaste un pago de US$${p.montoUSD}`, detalle: 'Mamá está protegida', ts: Date.now(), tono: 'verde' }, ...s.feedCarlos],
          });
          toast.success(`🛡️ Rosa acaba de proteger US$${p.montoUSD}`, { description: 'Casi 2 meses de remesa.' });
        } else {
          set({ alertasCarlos: alertas });
          sumarPrueba({ icono: '🛡️', texto: `${primerNombre(guardian())} confirmó desde su teléfono: no es él.`, peso: 13 });
          toast('Le avisamos a mamá: no eres tú', { description: 'Si intenta pagar, el pago te espera.' });
        }
      } else {
        if (p && p.estado !== 'bloqueado') {
          set({ pausa: { ...p, estado: 'aprobado' }, pantallaRosa: 'pagado', saldoRosaUSD: Math.max(0, s.saldoRosaUSD - p.montoUSD), alertasCarlos: alertas });
          toast('Confirmaste el pago de mamá');
        } else {
          set({ alertasCarlos: alertas });
        }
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

    volverInicio: () => set({ pantallaRosa: 'inicio', veredicto: null, clave: { estado: 'idle', pregunta: GRAFO.recuerdos[0].pregunta }, error: null }),

    setModoVivo: (v) => set({ modoVivo: v }),

    setTab: (t) => set(t === 'rosa' ? { tabMovil: t, sinLeerRosa: 0 } : { tabMovil: t, sinLeerCarlos: 0 }),

    reiniciar: () => set({ ...INICIAL(), tabMovil: get().tabMovil }),
  };
});
