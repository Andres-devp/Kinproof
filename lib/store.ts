'use client';

import { toast } from 'sonner';
import { create } from 'zustand';
import { ESCENARIOS, type EscenarioId, veredictoCacheado } from './escenarios';
import { GRAFO, familiarPorId, guardian, primerNombre } from './familia';
import { esCuentaConocida, plano } from './reglas';
import type { Prueba, Veredicto } from './types';
import { type Contacto, aQuienLlamar } from './veredicto';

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
  /** Quién frenó el pago: Rosa misma, o alguien de la familia (desde la app o por teléfono). */
  por: 'rosa' | 'familia';
  quien?: string;
  via?: 'app' | 'llamada';
}

/** Llamada real entre la familia (no la del estafador): Rosa llama a un número de confianza, o Carlos llama a Rosa. */
export interface LlamadaFamiliar {
  id: string;
  de: 'rosa' | 'carlos';
  /** La otra persona, vista desde Rosa. */
  contacto: Contacto;
  estado: 'sonando' | 'conectada';
  /** Lo que dice la otra persona (se muestra como subtítulo). */
  frase: string;
  /** Al colgar, la llamada confirma que era una estafa y frena el pago. */
  confirmaEstafa: boolean;
  /** Advertencia de Kinproof durante la llamada. */
  aviso?: string;
  inicio: number;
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
  /** E5: alguien intentó aprobar con Face ID y no era Carlos. */
  faceIdFallido?: boolean;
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
  llamadaFamiliar: LlamadaFamiliar | null;
  /** Qué hacer si Rosa decide seguir después de la intervención "Cuelga primero". */
  trasIntervencion: 'confirmar' | 'pagarIgual' | 'sinMensaje' | null;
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
  /** Rosa llama a un número de confianza (por defecto, el que corresponde según el veredicto). */
  llamarVerificado: (contacto?: Contacto) => void;
  contestarFamiliar: () => void;
  colgarFamiliar: () => void;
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
  llamadaFamiliar: null as LlamadaFamiliar | null,
  trasIntervencion: null as DemoState['trasIntervencion'],
  intervencion: false,
  intervencionVista: false,
  llamada: 'ninguna' as 'ninguna' | 'entrante' | 'activa',
  llamadaInicio: null as number | null,
  pago: null as PagoBorrador | null,
  cierre: null as Cierre | null,
  pagoLibre: false,
  mensaje: mensajeDe('E1'),
  pantallaRosa: 'inicio' as PantallaRosa,
  veredicto: null as Veredicto | null,
  error: null as string | null,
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

/** ¿Hay algo sospechoso en juego? (veredicto no verde, pausa activa o un pago a cuenta nueva). */
function hayRiesgo(s: Pick<DemoState, 'veredicto' | 'pausa' | 'pago' | 'mensaje'>): boolean {
  if (s.veredicto && s.veredicto.riesgo !== 'verde') return true;
  if (s.pausa && (s.pausa.estado === 'esperando' || s.pausa.estado === 'segunda_confirmacion')) return true;
  if (s.pago && !s.pago.cuentaConocida) return true;
  return false;
}

/** A quién debe llamar Rosa ahora mismo: según el veredicto o, si no hay, según el escenario. */
export function contactoParaLlamar(s: Pick<DemoState, 'veredicto' | 'mensaje'>): Contacto {
  if (s.veredicto) return aQuienLlamar(s.veredicto);
  const e = s.mensaje?.escenario ? ESCENARIOS[s.mensaje.escenario] : undefined;
  if (e?.dispositivoNuevoDe) return aQuienLlamar({ riesgo: 'ambar', familiarVerificado: e.dispositivoNuevoDe, extraccion: e.extraccion });
  return aQuienLlamar(null);
}

export const etiquetaLlamar = (c: Contacto) => (c.tipo === 'banco' ? 'Llamar a tu banco (número oficial)' : `Llamar a ${c.nombre} a su número`);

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

  /** Un familiar confirmó (desde la app o por teléfono) que no era él: se frena el pago y Rosa lo ve, esté donde esté. */
  const frenarPorFamilia = (quien: string, via: 'app' | 'llamada') => {
    const s = get();
    const p = s.pausa && (s.pausa.estado === 'esperando' || s.pausa.estado === 'segunda_confirmacion') ? s.pausa : null;
    const monto = p?.montoUSD ?? s.pago?.montoUSD ?? 0;
    const esCarlos = quien === primerNombre(guardian());
    set({
      pausa: p ? { ...p, estado: 'bloqueado' } : s.pausa,
      pago: null,
      appRosa: 'belo',
      pantallaRosa: 'bloqueado',
      cierre: { montoUSD: monto, por: 'familia', quien, via },
      protegidoUSD: s.protegidoUSD + monto,
      llamada: 'ninguna',
      intervencion: false,
      alertasCarlos: s.alertasCarlos.map((a) => (a.tipo === 'pausa' || a.tipo === 'suplantacion' ? { ...a, resuelta: true } : a)),
      sinLeerRosa: s.tabMovil === 'carlos' ? s.sinLeerRosa + 1 : 0,
      feedCarlos: [
        {
          id: id(),
          icono: '🛡️',
          texto: monto ? (esCarlos ? `Bloqueaste un pago de US$${monto}` : `${quien} frenó un pago de US$${monto}`) : esCarlos ? 'Le avisaste a mamá que no eres tú' : `${quien} le avisó a mamá`,
          detalle: 'Mamá está protegida',
          ts: Date.now(),
          tono: 'verde',
        },
        ...s.feedCarlos,
      ],
    });
    if (monto) toast.success(`🛡️ Rosa acaba de proteger US$${monto}`, { description: 'Casi 2 meses de remesa.' });
    else toast(`Mamá ya sabe que no era ${esCarlos ? 'Carlos' : 'él'}`);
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
        llamadaFamiliar: null,
        trasIntervencion: null,
        alertasCarlos: [], // cada escenario empieza limpio: no se mezclan alertas de otro caso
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
      // Pagar a una cuenta nueva mientras habla por teléfono: "Cuelga primero".
      if (get().llamada === 'activa' && !get().intervencionVista) {
        set({ intervencion: true, trasIntervencion: 'confirmar' });
        return;
      }
      // Cuenta nueva y monto alto: Kinproof frena el pago antes de que salga la plata.
      set({ pantallaRosa: 'revision' });
    },

    pagoSinMensaje: () => {
      const { pago, llamada, intervencionVista } = get();
      if (!pago) return;
      if (llamada === 'activa' && !intervencionVista) {
        set({ intervencion: true, trasIntervencion: 'sinMensaje' });
        return;
      }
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
        const dispositivoNuevoDe = mensaje.escenario ? ESCENARIOS[mensaje.escenario].dispositivoNuevoDe : undefined;
        const v = await llamarEscudo({ texto: mensaje.texto, remitente: mensaje.remitente, imagenDataUrl: mensaje.imagenDataUrl, llamadaActiva, dispositivoNuevoDe });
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
        set({ intervencion: true, trasIntervencion: 'pagarIgual' });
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

    llamarVerificado: (contactoDado) => {
      const s = get();
      if (s.llamada !== 'ninguna') get().colgar(); // primero se corta la llamada del estafador
      const contacto = contactoDado ?? contactoParaLlamar(s);
      const enRiesgo = hayRiesgo(s);
      const e5 = s.mensaje?.escenario === 'E5';
      let frase: string;
      let confirmaEstafa = false;
      if (contacto.tipo === 'banco') {
        frase = 'Le habla su banco. Nosotros nunca le pedimos códigos ni claves por mensaje ni por llamada. No comparta nada.';
        confirmaEstafa = enRiesgo;
      } else if (contacto.id === guardian().id) {
        frase = enRiesgo
          ? 'Mamá, no soy yo. Mi número es el de siempre. No le mandes nada a nadie.'
          : 'Hola, mamá. Todo bien por acá. ¿Necesitas algo?';
        confirmaEstafa = enRiesgo;
      } else if (e5) {
        frase = '¡Mami, no mandes nada! A Carlos le robaron el celular esta mañana, me acaba de escribir desde el computador.';
        confirmaEstafa = true;
      } else {
        frase = enRiesgo ? 'Mami, yo no sé nada de eso. No mandes nada hasta hablar con Carlos.' : 'Hola, mami. ¿Todo bien?';
        confirmaEstafa = enRiesgo;
      }
      const llamada: LlamadaFamiliar = { id: id(), de: 'rosa', contacto, estado: 'sonando', frase, confirmaEstafa, inicio: Date.now() };
      set({ llamadaFamiliar: llamada, intervencion: false });
      if (contacto.id === guardian().id) {
        // Carlos tiene teléfono en la demo: le suena y contesta él.
        set({
          vibrarCarlos: Date.now(),
          sinLeerCarlos: s.tabMovil === 'rosa' ? s.sinLeerCarlos + 1 : 0,
          feedCarlos: [{ id: id(), icono: '📞', texto: 'Mamá te llamó a tu número verificado', ts: Date.now(), tono: 'neutro' }, ...s.feedCarlos],
        });
      } else {
        // Ana y el banco no tienen teléfono en la demo: contestan solos.
        setTimeout(() => {
          const l = get().llamadaFamiliar;
          if (l?.id === llamada.id && l.estado === 'sonando') set({ llamadaFamiliar: { ...l, estado: 'conectada', inicio: Date.now() } });
        }, 1600);
      }
    },

    contestarFamiliar: () => {
      const l = get().llamadaFamiliar;
      if (l?.estado === 'sonando') set({ llamadaFamiliar: { ...l, estado: 'conectada', inicio: Date.now() } });
    },

    colgarFamiliar: () => {
      const l = get().llamadaFamiliar;
      set({ llamadaFamiliar: null });
      if (!l || l.estado !== 'conectada' || !l.confirmaEstafa) return;
      if (l.contacto.tipo === 'banco') {
        sumarPrueba({ icono: '📞', texto: 'Llamaste a tu banco a su número oficial: nunca piden códigos por mensaje.', peso: 13 });
        set({ appRosa: 'belo', pantallaRosa: get().veredicto ? 'veredicto' : get().pantallaRosa });
        return;
      }
      frenarPorFamilia(l.contacto.nombre, 'llamada');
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
      const monto = p?.montoUSD ?? s.pago?.montoUSD ?? 0;

      if (decision === 'no_soy_yo') {
        frenarPorFamilia(primerNombre(guardian()), 'app');
        return;
      }

      // E5: el celular de Carlos lo tiene un ladrón. Aprobar pide Face ID, y la cara no coincide.
      if (s.mensaje?.escenario === 'E5' && monto) {
        set({
          alertasCarlos: s.alertasCarlos.map((a) => (a.tipo === 'pausa' && !a.resuelta ? { ...a, faceIdFallido: true } : a)),
          feedCarlos: [{ id: id(), icono: '🛡️', texto: 'Face ID no reconoció a Carlos', detalle: 'El pago de mamá sigue en pausa', ts: Date.now(), tono: 'rojo' }, ...s.feedCarlos],
        });
        toast.error('Face ID no reconoció a Carlos', { description: 'El pago sigue en pausa. Tener el celular no basta para aprobarlo.' });
        return;
      }

      if (monto) {
        set({
          pausa: p ? { ...p, estado: 'aprobado' } : s.pausa,
          appRosa: 'belo',
          pantallaRosa: 'pagado',
          saldoRosaUSD: Math.max(0, s.saldoRosaUSD - monto),
          alertasCarlos: alertas,
          sinLeerRosa: s.tabMovil === 'carlos' ? s.sinLeerRosa + 1 : 0,
        });
        toast('Confirmaste el pago de mamá');
      } else {
        set({ alertasCarlos: alertas });
      }
    },

    carlosLlamaAMama: () => {
      const s = get();
      if (s.llamadaFamiliar) return;
      const g = guardian();
      const pendiente = s.alertasCarlos.some((a) => !a.resuelta) || hayRiesgo(s);
      const e5 = s.mensaje?.escenario === 'E5';
      const llamada: LlamadaFamiliar = {
        id: id(),
        de: 'carlos',
        contacto: { nombre: primerNombre(g), numero: g.telefonos[0].numero, tipo: 'familia', id: g.id },
        estado: 'sonando',
        // E5: quien llama desde el celular de Carlos es el ladrón.
        frase: e5
          ? 'Mami… sí soy yo… hazme el pago rápido porfa, que no te escucho bien…'
          : pendiente
            ? 'Mamá, soy yo, Carlos, desde mi número de siempre. Ese mensaje no es mío: no le mandes nada a nadie.'
            : 'Hola, mamá. Te llamaba para saludarte. ¿Te llegó lo del mercado?',
        confirmaEstafa: !e5 && pendiente,
        aviso: e5 ? 'La cuenta de Carlos se abrió hace 20 min en un celular nuevo. Si dudas, cuelga y llama a Ana.' : undefined,
        inicio: Date.now(),
      };
      set({ llamadaFamiliar: llamada, sinLeerRosa: s.tabMovil === 'carlos' ? s.sinLeerRosa + 1 : 0 });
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

    colgar: () => set({ llamada: 'ninguna', llamadaInicio: null, intervencion: false, intervencionVista: false, trasIntervencion: null }),

    cerrarIntervencion: () => {
      const accion = get().trasIntervencion;
      set({ intervencion: false, intervencionVista: true, trasIntervencion: null });
      if (accion === 'confirmar') get().confirmarEnvio();
      else if (accion === 'sinMensaje') get().pagoSinMensaje();
      else get().pagarIgual();
    },

    volverInicio: () => set({ pantallaRosa: 'inicio', pago: null, cierre: null, veredicto: null, clave: { estado: 'idle', pregunta: GRAFO.recuerdos[0].pregunta }, error: null }),

    setModoVivo: (v) => set({ modoVivo: v }),

    setTab: (t) => set(t === 'rosa' ? { tabMovil: t, sinLeerRosa: 0 } : { tabMovil: t, sinLeerCarlos: 0 }),

    reiniciar: () => set({ ...INICIAL(), tabMovil: get().tabMovil }),
  };
});

/** Hook: a quién llamar ahora. Lee el estado por partes para no crear un objeto nuevo dentro del selector (evita renders infinitos). */
export function useContactoParaLlamar(): Contacto {
  const veredicto = useDemo((s) => s.veredicto);
  const mensaje = useDemo((s) => s.mensaje);
  return contactoParaLlamar({ veredicto, mensaje });
}
