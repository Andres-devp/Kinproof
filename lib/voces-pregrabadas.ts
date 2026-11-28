/**
 * Frases del guion pregrabadas con ElevenLabs (texto normalizado → archivo en /public/audio).
 * Lo regenera `npm run voces` (scripts/generar-voces.ts). Vacío = se usan /api/voz o la voz del navegador.
 */
export const PREGRABADAS: Record<string, string> = {};
