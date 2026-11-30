/**
 * Frases fijas que Kinproof dice en voz alta. Están centralizadas para que la app y el
 * script que las pregraba con ElevenLabs (scripts/generar-voces.mts) usen exactamente el mismo texto.
 */
export const FRASES = {
  bloqueado: (monto: number, guardian: string) => `Listo, Rosa. Protegiste ${monto} dólares. ${guardian} confirmó que no era él.`,
  claveFallo: (nombre: string) => `No supo la respuesta, Rosa. ${nombre} sí la sabe. No le mandes nada.`,
  claveAcierto: (nombre: string) => `Respondió bien. Es ${nombre}.`,
  pausa: (guardian: string) => `Tú elegiste que los pagos a cuentas nuevas esperen a ${guardian}. Ya le avisamos.`,
  cancelado: (monto: number) => `Bien hecho, Rosa. Protegiste ${monto} dólares. La plata nunca salió de tu cuenta.`,
  avisoGuardian: (guardian: string) => `${guardian} confirmó que no te escribió él. No le mandes nada a ese número.`,
  intervencion: () => 'Rosa, estás en una llamada. Los estafadores piden plata mientras hablan. Cuelga primero.',
};

/** Texto tal como se manda a la voz: sin emojis y con montos legibles ("US$150" → "150 dólares"). */
export function textoParaVoz(texto: string): string {
  return texto
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/US\$\s?(\d+(?:[.,]\d+)?)/g, '$1 dólares')
    .replace(/\s+/g, ' ')
    .trim();
}
