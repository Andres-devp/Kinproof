import { GRAFO, familiarPorId, guardian, primerNombre } from './familia';
import type { Accion, Extraccion, Fuente, ResultadoReglas, Veredicto } from './types';

const PAIS: Record<string, string> = { CL: 'Chile', AR: 'Argentina', ES: 'España', VE: 'Venezuela', CO: 'Colombia', BO: 'Bolivia' };

export function tituloDe(r: ResultadoReglas): string {
  if (r.riesgo === 'verde') {
    return r.familiarVerificado ? `Es ${primerNombre(familiarPorId(r.familiarVerificado))} de verdad` : 'Todo se ve bien';
  }
  if (r.familiarSuplantado) return `Ese no es ${primerNombre(familiarPorId(r.familiarSuplantado))}`;
  if (r.familiarVerificado) return `Es el número de ${primerNombre(familiarPorId(r.familiarVerificado))}, pero cuidado`;
  return 'Cuidado con este mensaje';
}

export interface Contacto {
  nombre: string;
  numero: string;
  tipo: 'familia' | 'banco';
  /** Id del familiar, si es de la familia. */
  id?: string;
}

const RE_INSTITUCION = /banco|belo|soporte|asesor|seguridad|entidad/i;

/** Número oficial (sintético) del banco para la demo. */
export const BANCO_OFICIAL: Contacto = { nombre: 'tu banco', numero: '0500-555-0100', tipo: 'banco' };

/**
 * ¿A quién debe llamar Rosa para confirmar? Siempre a un número de confianza, nunca al que escribió:
 * - Se hacen pasar por un familiar → a ese familiar, a su número verificado.
 * - Escriben desde el número real de un familiar, pero algo no cuadra (celular robado) → a OTRO familiar.
 * - Dicen ser del banco → al número oficial del banco.
 * - Si no, al guardián.
 */
export function aQuienLlamar(v?: Pick<Veredicto, 'riesgo' | 'familiarSuplantado' | 'familiarVerificado' | 'extraccion'> | null): Contacto {
  const comoContacto = (id?: string): Contacto | undefined => {
    const f = familiarPorId(id);
    return f ? { nombre: primerNombre(f), numero: f.telefonos[0].numero, tipo: 'familia', id: f.id } : undefined;
  };
  if (v?.familiarSuplantado) return comoContacto(v.familiarSuplantado)!;
  if (v?.familiarVerificado && v.riesgo !== 'verde') {
    const otro = GRAFO.familiares.find((f) => f.id !== v.familiarVerificado);
    return comoContacto(otro?.id)!;
  }
  const x = v?.extraccion;
  if (x && ((x.remitente_dice_ser && RE_INSTITUCION.test(x.remitente_dice_ser)) || x.pide_codigo_o_clave)) return BANCO_OFICIAL;
  return comoContacto(guardian().id)!;
}

export function accionesDe(r: ResultadoReglas, x: Extraccion): Accion[] {
  if (r.riesgo === 'verde') return x.pide_dinero ? ['pagar', 'listo'] : ['listo'];
  const acciones: Accion[] = [];
  // Se hacen pasar por un familiar, o escriben desde su número real (¿celular robado?): la pregunta de familia sirve en los dos casos.
  if (r.familiarSuplantado || r.familiarVerificado) acciones.push('preguntar_clave');
  acciones.push('llamar_verificado');
  if (x.pide_dinero) acciones.push('pagar_igual');
  return acciones;
}

/**
 * Explicación cálida generada SIN IA, solo con los hechos de las reglas.
 * Se usa para las respuestas cacheadas y como respaldo si la API no responde.
 */
export function explicacionLocal(r: ResultadoReglas, x: Extraccion, ctx: { llamadaActiva?: boolean; dispositivoNuevo?: boolean } = {}): string {
  const g = guardian();
  if (r.riesgo === 'verde') {
    const f = familiarPorId(r.familiarVerificado);
    if (f) {
      const extra = x.pide_dinero && r.cuentaConocida ? ' Y esa cuenta es de tus pagos de siempre.' : ' Te escribe desde su número de siempre.';
      return `Es ${primerNombre(f)} de verdad, puedes estar tranquila.${extra}`;
    }
    return `Todo se ve bien, Rosa. Igual, si alguien te pide plata, pregúntale primero a ${primerNombre(g)}.`;
  }
  const inicioLlamada = ctx.llamadaActiva ? 'Cuelga primero. ' : '';
  const f = familiarPorId(r.familiarSuplantado);
  if (f) {
    const ultimo = r.pruebas.find((p) => p.icono === '💸');
    const envio = ultimo ? ` y ${ultimo.texto.charAt(0).toLowerCase()}${ultimo.texto.slice(1).replace(/\.$/, '')}` : '';
    return `${inicioLlamada}Rosa, ese no es ${primerNombre(f)}. ${primerNombre(f)} te escribe siempre desde su número de ${PAIS[f.pais] ?? 'siempre'}${envio}. No pagues: pregúntale algo que solo él sabe.`;
  }
  const verificado = familiarPorId(r.familiarVerificado);
  if (verificado) {
    const otro = aQuienLlamar({ riesgo: r.riesgo, familiarVerificado: r.familiarVerificado, extraccion: x });
    const celular = ctx.dispositivoNuevo ? ` y su cuenta se abrió hace poco en un celular nuevo` : '';
    return `${inicioLlamada}Rosa, el mensaje viene del número de ${primerNombre(verificado)}, pero te pide plata para una cuenta que nadie de tu familia usa${celular}. Puede que alguien tenga su teléfono. No pagues: llama a ${otro.nombre} para confirmar.`;
  }
  const fuerte = r.pruebas[0]?.texto ?? 'Este mensaje tiene señales de estafa.';
  const contacto = aQuienLlamar({ riesgo: r.riesgo, extraccion: x });
  const llamar = contacto.tipo === 'banco' ? 'llama a tu banco a su número oficial' : `llama a ${contacto.nombre} a su número de siempre`;
  return `${inicioLlamada}Rosa, cuidado con este mensaje. ${fuerte} No pagues todavía: ${llamar}.`;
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
