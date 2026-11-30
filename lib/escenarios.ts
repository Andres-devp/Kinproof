import { GRAFO } from './familia';
import { evaluar } from './reglas';
import type { Extraccion, Veredicto } from './types';
import { construirVeredicto, explicacionLocal } from './veredicto';

export type EscenarioId = 'E1' | 'E2' | 'E3' | 'E5';

export interface Escenario {
  id: EscenarioId;
  etiqueta: string;
  remitente: string;
  /** Cómo se ve el remitente en el chat de Rosa. */
  nombreChat: string;
  texto: string;
  hora: string;
  /** Extracción revisada a mano (equivale a la salida de la IA para este mensaje). */
  extraccion: Extraccion;
  /** Respuesta del impostor / del familiar a la clave familiar. */
  respuestaClave: string;
  /** Banco del pago móvil, para el formulario de Belo. */
  banco?: string;
  /** Señal de la billetera para este escenario (E5: la cuenta del familiar se abrió en un celular nuevo). */
  dispositivoNuevoDe?: string;
}

export const ESCENARIOS: Record<EscenarioId, Escenario> = {
  E1: {
    id: 'E1',
    etiqueta: 'Estafa · pide US$120',
    remitente: '+58 412 555 0199',
    nombreChat: '+58 412 555 0199',
    hora: '10:42',
    texto:
      'Hola mami, soy Carlos 😔 me robaron el teléfono y este es mi número nuevo. Necesito que me hagas un pago móvil urgente de 120 dólares, es para pagar algo hoy mismo, después te explico. 0414-555-0199, Banco de Venezuela, C.I. V-27.555.019. Porfa no le digas a nadie 🙏',
    extraccion: {
      remitente_numero: '+58 412 555 0199',
      remitente_dice_ser: 'Carlos',
      dice_cambio_de_numero: true,
      pide_dinero: true,
      monto: { valor: 120, moneda: 'USD' },
      cuenta_destino: '0414-555-0199',
      urgencia: true,
      pide_secreto: true,
      pide_codigo_o_clave: false,
      otras_senales: ['Dice que le robaron el teléfono', 'Pide pago móvil a un tercero', 'Pide no contarle a nadie'],
      riesgo_ia: 'rojo',
    },
    respuestaClave: 'jaja mami no me acuerdo 😅 apúrate porfa que es urgente',
    banco: 'Banco de Venezuela',
  },
  E2: {
    id: 'E2',
    etiqueta: 'Carlos real · solo saluda',
    remitente: '+56 9 8123 4567',
    nombreChat: 'Carlos 🇨🇱',
    hora: '10:51',
    texto: 'Mamá, ya te mandé lo del mercado de este mes por Belo, avísame si te llegó. Te quiero ❤️',
    extraccion: {
      remitente_numero: '+56 9 8123 4567',
      remitente_dice_ser: null,
      dice_cambio_de_numero: false,
      pide_dinero: false,
      monto: null,
      cuenta_destino: null,
      urgencia: false,
      pide_secreto: false,
      pide_codigo_o_clave: false,
      otras_senales: [],
      riesgo_ia: 'verde',
    },
    respuestaClave: 'Canela 🐶 ¿por qué, mamá? ¿pasó algo?',
  },
  E3: {
    id: 'E3',
    etiqueta: 'Ana · pago habitual',
    remitente: '+54 9 11 5555 0101',
    nombreChat: 'Ana 🇦🇷',
    hora: '11:05',
    texto: 'Mami, ¿le puedes pagar 15 dólares a la Sra. Carmen por lo de las empanadas? Yo te lo repongo.',
    extraccion: {
      remitente_numero: '+54 9 11 5555 0101',
      remitente_dice_ser: null,
      dice_cambio_de_numero: false,
      pide_dinero: true,
      monto: { valor: 15, moneda: 'USD' },
      cuenta_destino: 'Sra. Carmen',
      urgencia: false,
      pide_secreto: false,
      pide_codigo_o_clave: false,
      otras_senales: [],
      riesgo_ia: 'verde',
    },
    respuestaClave: 'Canela, mami 😂',
    banco: 'Pago móvil · cuenta de siempre',
  },
  E5: {
    id: 'E5',
    etiqueta: 'Celular robado de Carlos',
    remitente: '+56 9 8123 4567',
    nombreChat: 'Carlos 🇨🇱',
    hora: '11:20',
    texto:
      'Mami, ¿me puedes hacer un pago móvil de 150 dólares a esta cuenta? Es lo del arriendo de un amigo, después te explico 🙏 0412-555-0777, Banesco, C.I. V-25.555.077',
    extraccion: {
      remitente_numero: '+56 9 8123 4567',
      remitente_dice_ser: null,
      dice_cambio_de_numero: false,
      pide_dinero: true,
      monto: { valor: 150, moneda: 'USD' },
      cuenta_destino: '0412-555-0777',
      urgencia: false,
      pide_secreto: false,
      pide_codigo_o_clave: false,
      otras_senales: ['Pide pagar a un tercero que la familia no conoce'],
      riesgo_ia: 'ambar',
    },
    respuestaClave: 'jajaja mami qué pregunta 😅 ¿me haces el pago porfa?',
    banco: 'Banesco',
    dispositivoNuevoDe: 'carlos',
  },
};

/** Veredicto cacheado: mismas reglas y misma explicación que el camino en vivo, pero instantáneo. */
export function veredictoCacheado(id: EscenarioId, ctx: { llamadaActiva?: boolean } = {}): Veredicto {
  const e = ESCENARIOS[id];
  const r = evaluar(e.extraccion, GRAFO, { llamadaActiva: ctx.llamadaActiva, textoOriginal: e.texto, dispositivoNuevoDe: e.dispositivoNuevoDe });
  return construirVeredicto(r, e.extraccion, explicacionLocal(r, e.extraccion, { ...ctx, dispositivoNuevo: Boolean(e.dispositivoNuevoDe) }), 'cache', 0);
}
