/**
 * Extractor de respaldo basado en patrones (sin IA). Se usa cuando no hay API key
 * o la llamada a Claude falla, para que "Prueba con tu propio mensaje" nunca se rompa.
 * Devuelve el mismo contrato que la extracción de Claude.
 */
import { GRAFO } from './familia';
import { plano } from './reglas';
import type { Extraccion } from './types';

const RE = {
  cambio: /(cambi[eé]\s+(de\s+)?n[uú]mero|n[uú]mero\s+nuevo|nuevo\s+n[uú]mero|me\s+robaron\s+(el\s+)?(tel[eé]fono|celular|cel)|perd[ií]\s+(el\s+)?(tel[eé]fono|celular|cel)|se\s+me\s+(da[nñ]|rompi)[oó]\s+el\s+(tel[eé]fono|celular))/i,
  dinero: /(m[aá]nd(a|e|ame|arme)|transf[ie]r|deposit|p[aá]ga(me|le|r)?|pago\s+m[oó]vil|env[ií](a|e|ame|ar)|pr[eé]sta(me)?|yapea|necesito\s+.{0,30}(plata|dinero|d[oó]lares|bs|real))/i,
  urgencia: /(urgente|ya\s+mismo|hoy\s+mismo|ahorita|r[aá]pido|ap[uú]rate|cuanto\s+antes|ahora\s+mismo|de\s+inmediato)/i,
  secreto: /(no\s+le\s+digas|no\s+(se\s+lo\s+)?cuentes|entre\s+nosotr[oa]s|es\s+secreto|no\s+le\s+comentes)/i,
  codigo: /(c[oó]digo|contrase[nñ]a|\bpin\b|token|clave\s+(de|del)\s+(banco|tarjeta|acceso)|te\s+lleg[oó]\s+un\s+sms)/i,
  montoPrefijo: /(?:US\$|USD|U\$S|\$)\s?(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\d+)/i,
  montoSufijo: /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\d+)\s?(d[oó]lares|usd|verdes|bs\.?|bol[ií]vares)/i,
  cuentaVE: /(0\d{3}[-\s.]?\d{3}[-\s.]?\d{4})/,
  cuentaLarga: /(\d[\d\s-]{9,}\d)/,
  persona: /(?:a\s+la|al|a)\s+((?:sra|sr|se[nñ]ora|se[nñ]or|don|do[nñ]a)\.?\s+\p{L}+)/iu,
  soy: /\bsoy\s+(tu\s+)?(\p{L}+)/iu,
};

const aNumero = (s: string) => {
  const limpio = s.replace(/[.,](\d{3})(?!\d)/g, '$1').replace(',', '.');
  return Number.parseFloat(limpio);
};

export function extraccionLocal(texto: string, remitente?: string | null): Extraccion {
  const t = texto ?? '';
  const otras: string[] = [];

  // ¿A quién dice ser?
  let dice: string | null = null;
  const soy = t.match(RE.soy);
  if (soy) dice = soy[1] ? `tu ${soy[2]}` : soy[2];
  if (!dice) {
    for (const f of GRAFO.familiares) {
      const n = [f.nombre.split(' ')[0], ...f.apodos].find((a) => new RegExp(`(^|[^a-z])${plano(a)}([^a-z]|$)`).test(plano(t)));
      if (n) {
        dice = n;
        break;
      }
    }
  }
  if (!dice && /\btu\s+(hij[oa])\b/i.test(t)) dice = t.match(/\btu\s+(hij[oa])\b/i)![0];
  if (!dice && /\b(banco|belo|soporte|asesor)\b/i.test(t) && /\bsoy|somos|le\s+escribimos|te\s+escribimos\b/i.test(t)) dice = 'el banco';

  // Monto
  let monto: Extraccion['monto'] = null;
  const pre = t.match(RE.montoPrefijo);
  const suf = t.match(RE.montoSufijo);
  if (pre) monto = { valor: aNumero(pre[1]), moneda: 'USD' };
  else if (suf) monto = { valor: aNumero(suf[1]), moneda: /bs|bol/i.test(suf[2]) ? 'VES' : 'USD' };

  // Cuenta de destino
  let cuenta: string | null = null;
  const ve = t.match(RE.cuentaVE);
  const persona = t.match(RE.persona);
  if (ve) cuenta = ve[1];
  else if (persona) cuenta = persona[1];
  else {
    const larga = t.match(RE.cuentaLarga);
    if (larga) cuenta = larga[1].trim();
  }

  const pide_dinero = RE.dinero.test(t) || (Boolean(monto) && /necesito|me\s+haces|puedes/i.test(t));
  const urgencia = RE.urgencia.test(t);
  const pide_secreto = RE.secreto.test(t);
  const pide_codigo_o_clave = RE.codigo.test(t);
  const dice_cambio_de_numero = RE.cambio.test(t);

  if (dice_cambio_de_numero) otras.push('Dice que cambió de número');
  if (urgencia) otras.push('Mete prisa');
  if (pide_secreto) otras.push('Pide guardar el secreto');

  return {
    remitente_numero: remitente?.trim() || null,
    remitente_dice_ser: dice,
    dice_cambio_de_numero,
    pide_dinero,
    monto,
    cuenta_destino: pide_dinero ? cuenta : null,
    urgencia,
    pide_secreto,
    pide_codigo_o_clave,
    otras_senales: otras.slice(0, 5),
    riesgo_ia: 'verde', // el extractor local no opina: deciden las reglas
  };
}
