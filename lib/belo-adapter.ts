/**
 * BeloAdapter: contrato pensado sobre la API B2B de Belo (cuentas por usuario final,
 * autorización de pagos en tiempo real y webhooks firmados).
 *
 * En producción, Kinproof corre dentro del hook de AUTORIZACIÓN EN TIEMPO REAL:
 *   - Las reglas dicen "approve"  → Belo sigue normal.
 *   - Las reglas dicen "hold"     → Belo retiene el pago y notifica al guardián.
 * La IA nunca llama a authorizePayment con "approve" por su cuenta: solo puede agregar fricción.
 *
 * Esta implementación es un mock en memoria para la demo (datos sintéticos).
 */
import { GRAFO } from './familia';
import { esCuentaConocida } from './reglas';
import type { GrafoFamiliar, Riesgo } from './types';

export type Riel = 'pago_movil' | 'qr' | 'belotag';
export type Decision = 'approve' | 'hold' | 'review';

export interface SolicitudPago {
  userId: string;
  to: string;
  amountUSD: number;
  rail: Riel;
  /** Riesgo que calculó Kinproof para el mensaje que originó el pago (si lo hay). */
  riesgoKinproof?: Riesgo;
}

export interface BeloAdapter {
  getFamilyGraph(userId: string): Promise<GrafoFamiliar>;
  authorizePayment(p: SolicitudPago): Promise<Decision>;
  holdPayment(paymentId: string, guardianId: string, minutes: number): Promise<{ releaseAt: number }>;
  notifyGuardian(guardianId: string, payload: unknown): Promise<void>;
}

const retenidos = new Map<string, { guardianId: string; releaseAt: number }>();
const notificaciones: { guardianId: string; payload: unknown; ts: number }[] = [];

export const beloMock: BeloAdapter = {
  async getFamilyGraph() {
    // Real: belotags vinculados + historial de envíos + teléfonos/dispositivos verificados por KYC.
    return GRAFO;
  },

  async authorizePayment({ to, amountUSD, rail, riesgoKinproof = 'verde' }) {
    const g = GRAFO;
    if (rail === 'belotag' || esCuentaConocida(to, g)) return 'approve';
    if (amountUSD >= g.reglasAceptadas.pausaBeneficiarioNuevoUSD && riesgoKinproof !== 'verde') return 'hold';
    return riesgoKinproof === 'rojo' ? 'review' : 'approve';
  },

  async holdPayment(paymentId, guardianId, minutes) {
    const releaseAt = Date.now() + minutes * 60_000;
    retenidos.set(paymentId, { guardianId, releaseAt });
    return { releaseAt };
  },

  async notifyGuardian(guardianId, payload) {
    // Real: push al teléfono del guardián + webhook firmado.
    notificaciones.push({ guardianId, payload, ts: Date.now() });
  },
};
