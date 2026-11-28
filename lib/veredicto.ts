import { familiarPorId, guardian, primerNombre } from './familia';
import type { Accion, Extraccion, Fuente, ResultadoReglas, Veredicto } from './types';

const PAIS: Record<string, string> = { CL: 'Chile', AR: 'Argentina', ES: 'España', VE: 'Venezuela', CO: 'Colombia', BO: 'Bolivia' };

export function tituloDe(r: ResultadoReglas): string {
  if (r.riesgo === 'verde') {
    return r.familiarVerificado ? `Es ${primerNombre(familiarPorId(r.familiarVerificado))} de verdad` : 'Todo se ve bien';
  }
  return r.familiarSuplantado ? `Ese no es ${primerNombre(familiarPorId(r.familiarSuplantado))}` : 'Cuidado con este mensaje';
}

export function accionesDe(r: ResultadoReglas, x: Extraccion): Accion[] {
  if (r.riesgo === 'verde') return x.pide_dinero ? ['pagar', 'listo'] : ['listo'];
  const acciones: Accion[] = [];
  if (r.familiarSuplantado) acciones.push('preguntar_clave');
  acciones.push('llamar_verificado');
  if (x.pide_dinero) acciones.push('pagar_igual');
  return acciones;
}

/**
 * Explicación cálida generada SIN IA, solo con los hechos de las reglas.
 * Se usa para las respuestas cacheadas y como respaldo si la API no responde.
 */
export function explicacionLocal(r: ResultadoReglas, x: Extraccion, ctx: { llamadaActiva?: boolean } = {}): string {
  const g = guardian();
  if (r.riesgo === 'verde') {
    const f = familiarPorId(r.familiarVerificado);
    if (f) {
      const extra = x.pide_dinero && r.cuentaConocida ? ' Y esa cuenta es de tus pagos de siempre.' : ' Te escribe desde su número de siempre.';
      return `Es ${primerNombre(f)} de verdad, puedes estar tranquila.${extra}`;
    }
    return `Todo se ve bien, mi amor. Igual, si alguien te pide plata, pregúntale primero a ${primerNombre(g)}.`;
  }
  const inicioLlamada = ctx.llamadaActiva ? 'Cuelga primero, mi amor. ' : '';
  const f = familiarPorId(r.familiarSuplantado);
  if (f) {
    const ultimo = r.pruebas.find((p) => p.icono === '💸');
    const envio = ultimo ? ` y ${ultimo.texto.charAt(0).toLowerCase()}${ultimo.texto.slice(1).replace(/\.$/, '')}` : '';
    return `${inicioLlamada}Mi amor, ese no es ${primerNombre(f)}. ${primerNombre(f)} te escribe siempre desde su número de ${PAIS[f.pais] ?? 'siempre'}${envio}. No pagues: pregúntale algo que solo él sabe.`;
  }
  const fuerte = r.pruebas[0]?.texto ?? 'Este mensaje tiene señales de estafa.';
  return `${inicioLlamada}Mi amor, cuidado con este mensaje. ${fuerte} No pagues todavía: llama a ${primerNombre(g)} a su número de siempre.`;
}

export function construirVeredicto(
  r: ResultadoReglas,
  x: Extraccion,
  explicacion: string,
  fuente: Fuente,
  ms: number,
): Veredicto {
  return { ...r, titulo: tituloDe(r), explicacion, acciones: accionesDe(r, x), extraccion: x, fuente, ms };
}
