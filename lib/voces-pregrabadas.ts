/**
 * Frases del guion pregrabadas con ElevenLabs (texto normalizado → archivo en /public/audio).
 * Voz: "Lucy - Warm Latin Spanish Female" (Bh4tkGuEEIADxUACafG5) · modelo: eleven_v4,
 * con indicaciones de tono ([warmly], [relieved]…) para que suenen naturales.
 * Se pueden regenerar con `npm run voces` (scripts/generar-voces.mts) si hay ELEVENLABS_API_KEY.
 * La clave debe ser idéntica a textoParaVoz(frase) para que la app la encuentre.
 * e1, e1-llamada, clave-fallo y bloqueado: "mi amor" se reemplazó por "Rosa" empalmando audio
 * (el "Rosa," sale de intervencion.mp3), sin generar voz nueva.
 */
export const PREGRABADAS: Record<string, string> = {
  'Rosa, ese no es Carlos. Carlos te escribe siempre desde su número de Chile y hace 2 días te mandó 150 dólares desde su cuenta verificada y no pidió nada. No pagues: pregúntale algo que solo él sabe.':
    '/audio/e1.mp3',
  'Cuelga primero. Rosa, ese no es Carlos. Carlos te escribe siempre desde su número de Chile. No pagues: pregúntale algo que solo él sabe.':
    '/audio/e1-llamada.mp3',
  'Es Carlos de verdad, puedes estar tranquila. Te escribe desde su número de siempre.': '/audio/e2.mp3',
  'Es Ana de verdad, puedes estar tranquila. Y esa cuenta es de tus pagos de siempre.': '/audio/e3.mp3',
  'No supo la respuesta, Rosa. Carlos sí la sabe. No le mandes nada.': '/audio/clave-fallo.mp3',
  'Tú elegiste que los pagos a cuentas nuevas esperen a Carlos. Ya le avisamos.': '/audio/pausa.mp3',
  'Listo, Rosa. Protegiste 120 dólares. Carlos confirmó que no era él.': '/audio/bloqueado.mp3',
  'Rosa, estás en una llamada. Los estafadores piden plata mientras hablan. Cuelga primero.': '/audio/intervencion.mp3',
};
