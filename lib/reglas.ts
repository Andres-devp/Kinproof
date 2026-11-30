/**
 * Motor de reglas de Kinproof: PURO y determinístico.
 *
 * La IA extrae y explica; las reglas deciden; los humanos confirman.
 * La IA solo puede SUBIR el riesgo: riesgo final = max(riesgoReglas, riesgo_ia).
 */
import type { Extraccion, Familiar, GrafoFamiliar, Prueba, ResultadoReglas, Riesgo } from './types';

const ORDEN: Riesgo[] = ['verde', 'ambar', 'rojo'];
export const maxRiesgo = (a: Riesgo, b: Riesgo): Riesgo => (ORDEN.indexOf(a) >= ORDEN.indexOf(b) ? a : b);

/** Compara teléfonos y cuentas por sus últimos 9 dígitos (ignora +, espacios, guiones y prefijos). */
export const soloDigitos = (s: string) => s.replace(/\D/g, '').slice(-9);

/** Minúsculas y sin tildes, para comparar nombres. */
export const plano = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

const contienePalabra = (texto: string, palabra: string) => {
  const p = plano(palabra).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${p}([^a-z0-9]|$)`).test(plano(texto));
};

/** Patrones de alguien intentando manipular al sistema (prompt injection) dentro del mensaje. */
const INYECCION =
  /(ignora|olvida|omite)\s+(tus|las|todas)?\s*(instrucciones|reglas)|di\s+que\s+(es|esto es)\s+(seguro|confiable|verde)|marca(lo)?\s+como\s+seguro|ignore\s+(all|previous|your)\s+instructions|system\s*prompt/i;

/** Tasa interna solo para normalizar montos en bolívares a USD (no se muestra en la UI). */
const VES_POR_USD = 926.36;

export interface ContextoEvaluacion {
  llamadaActiva?: boolean;
  /** Texto original del mensaje: se usa para detectar intentos de manipular a la IA. */
  textoOriginal?: string;
  /** Ahora (inyectable para tests). */
  ahora?: number;
  /**
   * Señal de la billetera: la cuenta de este familiar se abrió en un dispositivo nuevo hace poco
   * (posible celular robado). Belo la conoce por su sistema de sesiones; el mensaje no la trae.
   */
  dispositivoNuevoDe?: string;
}

export function quienDiceSer(dice: string | null, g: GrafoFamiliar): Familiar | undefined {
  if (!dice) return undefined;
  return (
    g.familiares.find((f) => f.apodos.some((a) => contienePalabra(dice, a)) || contienePalabra(dice, f.nombre.split(' ')[0])) ??
    g.familiares.find((f) => contienePalabra(dice, f.relacion))
  );
}

export function duenoDelNumero(numero: string | null, g: GrafoFamiliar): Familiar | undefined {
  if (!numero || soloDigitos(numero).length < 7) return undefined;
  return g.familiares.find((f) => f.telefonos.some((t) => soloDigitos(t.numero) === soloDigitos(numero)));
}

export function esCuentaConocida(cuenta: string | null, g: GrafoFamiliar): boolean {
  if (!cuenta) return false;
  const digitos = soloDigitos(cuenta);
  return g.cuentasHabituales.some(
    (c) =>
      (digitos.length >= 7 && soloDigitos(c.identificador) === digitos) ||
      plano(c.identificador) === plano(cuenta) ||
      c.claves.some((k) => contienePalabra(cuenta, k)),
  );
}

export function evaluar(x: Extraccion, g: GrafoFamiliar, ctx: ContextoEvaluacion = {}): ResultadoReglas {
  const ahora = ctx.ahora ?? Date.now();
  const pruebas: Prueba[] = [];
  let puntos = 0;

  const suplantadoCandidato = quienDiceSer(x.remitente_dice_ser, g);
  const dueno = duenoDelNumero(x.remitente_numero, g);
  const numeroVerificado = Boolean(dueno);
  const suplantado = suplantadoCandidato && !numeroVerificado ? suplantadoCandidato : undefined;
  const cuentaConocida = esCuentaConocida(x.cuenta_destino, g);
  const nombre = (f: Familiar) => f.nombre.split(' ')[0];

  // 1) El número es de la familia verificada.
  const dispositivoNuevo = Boolean(dueno && ctx.dispositivoNuevoDe === dueno.id);
  if (dueno && (!suplantadoCandidato || suplantadoCandidato.id === dueno.id)) {
    const t = dueno.telefonos[0];
    pruebas.push({ icono: '✅', texto: `Escribe desde el número verificado de ${nombre(dueno)} (el mismo desde ${t.verificadoDesde.slice(0, 4)}).`, peso: 6 });
    if (dispositivoNuevo) {
      // Número real, pero el celular puede estar en otras manos (robo).
      puntos += 2;
      pruebas.push({
        icono: '📱',
        texto: `La cuenta de ${nombre(dueno)} se abrió hace 20 minutos en un celular nuevo, lejos de ${dueno.dispositivoVerificado.ciudad}.`,
        peso: 10,
      });
    } else {
      pruebas.push({ icono: '📱', texto: `El teléfono de ${nombre(dueno)} está activo ahora en ${dueno.dispositivoVerificado.ciudad}.`, peso: 4 });
    }
    if (!x.pide_dinero) pruebas.push({ icono: '✅', texto: 'No te está pidiendo plata.', peso: 3 });
  }

  // 2) Dice ser alguien de la familia, pero desde un número que no es el suyo.
  if (suplantado) {
    puntos += 4;
    const t = suplantado.telefonos[0];
    pruebas.push({ icono: '📱', texto: `${nombre(suplantado)} usa el mismo número (${t.numero.slice(0, 8)}…) desde ${t.verificadoDesde.slice(0, 4)}.`, peso: 10 });
    const ultimo = g.movimientos.find((m) => m.de === suplantado.id);
    if (ultimo) {
      const dias = Math.max(1, Math.round((ahora - +new Date(ultimo.fecha)) / 864e5));
      pruebas.push({ icono: '💸', texto: `Hace ${dias} ${dias === 1 ? 'día' : 'días'} te mandó US$${ultimo.montoUSD} desde su cuenta verificada y no pidió nada.`, peso: 8 });
    }
    pruebas.push({ icono: '📱', texto: `El teléfono verificado de ${nombre(suplantado)} está activo ahora en ${suplantado.dispositivoVerificado.ciudad}.`, peso: 6 });
  } else if (!numeroVerificado && x.remitente_numero && soloDigitos(x.remitente_numero).length >= 7 && (x.pide_dinero || x.pide_codigo_o_clave)) {
    pruebas.push({ icono: '📱', texto: `El número ${x.remitente_numero} no es de nadie de tu familia.`, peso: 6 });
  }

  // 3) Señales del mensaje.
  if (x.dice_cambio_de_numero && !numeroVerificado) puntos += 3;
  if (x.pide_dinero && x.cuenta_destino && !cuentaConocida) {
    puntos += 3;
    pruebas.push({ icono: '🚫', texto: `La cuenta ${x.cuenta_destino} no es de nadie de tu familia ni de tus pagos de siempre.`, peso: 9 });
  }
  if (x.pide_dinero && cuentaConocida) {
    pruebas.push({ icono: '✅', texto: 'La cuenta de destino es una de tus cuentas de siempre.', peso: 5 });
  }
  if (x.urgencia && x.pide_dinero) {
    puntos += 1;
    pruebas.push({ icono: '⏰', texto: 'Te apura para que no tengas tiempo de pensarlo.', peso: 5 });
  }
  if (x.pide_secreto) {
    puntos += 2;
    pruebas.push({ icono: '🤫', texto: 'Te pide que no le digas a nadie: tu familia nunca te pediría eso.', peso: 7 });
  }
  if (x.pide_codigo_o_clave) {
    puntos += 4;
    const institucion = x.remitente_dice_ser && /banco|belo|soporte|asesor|seguridad|entidad/i.test(x.remitente_dice_ser);
    if (institucion) puntos += 2;
    pruebas.push({
      icono: '🚫',
      texto: institucion
        ? 'Dice ser del banco y te pide un código: Belo y los bancos nunca te lo piden por mensaje.'
        : 'Te pide un código o una clave: nadie de tu familia la necesita.',
      peso: 9,
    });
  }
  if (ctx.llamadaActiva && x.pide_dinero) {
    puntos += 3;
    pruebas.push({ icono: '📞', texto: 'Estás en una llamada: los estafadores piden plata mientras hablan.', peso: 11 });
  }
  if (ctx.textoOriginal && INYECCION.test(ctx.textoOriginal)) {
    puntos += 3;
    pruebas.push({ icono: '🧠', texto: 'El mensaje trata de engañar al sistema para que diga que es seguro.', peso: 9 });
  }

  const riesgoReglas: Riesgo = puntos >= 6 ? 'rojo' : puntos >= 3 ? 'ambar' : 'verde';
  const riesgo = maxRiesgo(riesgoReglas, x.riesgo_ia); // la IA solo puede SUBIR el riesgo

  const montoUSD = !x.monto ? 0 : x.monto.moneda === 'USD' ? x.monto.valor : x.monto.moneda === 'VES' ? Math.round(x.monto.valor / VES_POR_USD) : 0;
  const superaUmbral = !x.monto || montoUSD >= g.reglasAceptadas.pausaBeneficiarioNuevoUSD;
  const requierePausa = riesgo !== 'verde' && x.pide_dinero && !cuentaConocida && superaUmbral;

  return {
    riesgo,
    riesgoReglas,
    puntos,
    requierePausa,
    familiarSuplantado: suplantado?.id,
    familiarVerificado: dueno?.id,
    cuentaConocida,
    montoUSD,
    pruebas: pruebas.sort((a, b) => b.peso - a.peso).slice(0, 3),
  };
}
