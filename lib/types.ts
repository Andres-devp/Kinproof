export type Riesgo = 'verde' | 'ambar' | 'rojo';

export type Pais = 'VE' | 'CL' | 'AR' | 'ES' | 'CO' | 'BO';

export interface Familiar {
  id: string;
  nombre: string;
  relacion: 'hijo' | 'hija' | 'madre' | 'padre' | 'otro';
  apodos: string[];
  pais: Pais;
  telefonos: { numero: string; verificadoDesde: string }[];
  belotag: string;
  dispositivoVerificado: { modelo: string; ultimaActividad: string; ciudad: string };
  esGuardian?: boolean;
}

export interface CuentaHabitual {
  alias: string;
  identificador: string;
  riel: 'pago_movil' | 'qr' | 'belotag';
  /** Palabras con las que la familia se refiere a esta cuenta ("carmen", "farmacia"). */
  claves: string[];
}

export interface Movimiento {
  de: string;
  a: string;
  montoUSD: number;
  fecha: string;
  nota?: string;
  pidioAlgo: boolean;
}

export interface Recuerdo {
  pregunta: string;
  respuesta: string;
  aliasRespuesta: string[];
}

export interface GrafoFamiliar {
  titular: Familiar;
  familiares: Familiar[];
  cuentasHabituales: CuentaHabitual[];
  movimientos: Movimiento[];
  recuerdos: Recuerdo[];
  reglasAceptadas: { pausaBeneficiarioNuevoUSD: number; minutosEspera: number; guardianId: string };
}

/** Salida de la EXTRACCIÓN (la IA o el extractor local). Solo hechos: no decide. */
export interface Extraccion {
  remitente_numero: string | null;
  remitente_dice_ser: string | null;
  dice_cambio_de_numero: boolean;
  pide_dinero: boolean;
  monto: { valor: number; moneda: 'USD' | 'VES' | 'otro' } | null;
  cuenta_destino: string | null;
  urgencia: boolean;
  pide_secreto: boolean;
  pide_codigo_o_clave: boolean;
  otras_senales: string[];
  /** Opinión de la IA. Solo puede SUBIR el riesgo que calculan las reglas. */
  riesgo_ia: Riesgo;
}

export type IconoPrueba = '📱' | '💸' | '🚫' | '✅' | '⏰' | '🤫' | '📞' | '🧠' | '🛡️';

export interface Prueba {
  icono: IconoPrueba;
  texto: string;
  peso: number;
}

export interface ResultadoReglas {
  riesgo: Riesgo;
  riesgoReglas: Riesgo;
  puntos: number;
  requierePausa: boolean;
  familiarSuplantado?: string;
  familiarVerificado?: string;
  cuentaConocida: boolean;
  montoUSD: number;
  pruebas: Prueba[];
}

export type Accion = 'preguntar_clave' | 'llamar_verificado' | 'pagar_igual' | 'pagar' | 'listo';

export type Fuente = 'vivo' | 'cache' | 'respaldo';

export interface Veredicto extends ResultadoReglas {
  titulo: string;
  explicacion: string;
  acciones: Accion[];
  extraccion: Extraccion;
  fuente: Fuente;
  ms: number;
  /** Proveedor y modelo que respondió en vivo ("NVIDIA · nemotron-3.5-super-vl-120b-a12b"). */
  modelo?: string;
}
