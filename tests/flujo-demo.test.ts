import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDemo } from '../lib/store';

vi.mock('sonner', () => ({ toast: Object.assign(() => {}, { success: () => {} }) }));

const s = () => useDemo.getState();

describe('flujo de la demo: Kinproof frena el pago dentro de Belo', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    s().reiniciar();
  });

  it('E1: chat → Belo → enviar → Kinproof frena → rojo → Carlos dice «No soy yo» → Rosa ve el bloqueo', async () => {
    expect(s().appRosa).toBe('mensajes');
    s().abrirEnviar();
    expect(s().pago).toMatchObject({ montoUSD: 120, cuentaConocida: false });
    s().confirmarEnvio();
    expect(s().pantallaRosa).toBe('revision');
    const p = s().analizar();
    await vi.runAllTimersAsync();
    await p;
    expect(s().veredicto?.riesgo).toBe('rojo');
    expect(s().alertasCarlos[0].tipo).toBe('suplantacion');
    // Carlos responde mientras Rosa sigue viendo el veredicto (antes no pasaba nada en su teléfono)
    s().carlosResponde('no_soy_yo');
    expect(s().pantallaRosa).toBe('bloqueado');
    expect(s().cierre).toEqual({ montoUSD: 120, por: 'carlos' });
    expect(s().protegidoUSD).toBe(120);
  });

  it('E1 con pausa: «Pagar igual» → pausa → «No soy yo» → bloqueado aunque Rosa esté en otra app', async () => {
    s().abrirEnviar();
    s().confirmarEnvio();
    const p = s().analizar();
    await vi.runAllTimersAsync();
    await p;
    s().pagarIgual();
    expect(s().pantallaRosa).toBe('pausa');
    s().abrirApp('mensajes');
    s().carlosResponde('no_soy_yo');
    expect(s().appRosa).toBe('belo');
    expect(s().pantallaRosa).toBe('bloqueado');
    expect(s().saldoRosaUSD).toBe(186.4);
  });

  it('«No, es un pago mío» igual pasa por la pausa de cuidado', () => {
    s().abrirEnviar();
    s().confirmarEnvio();
    s().pagoSinMensaje();
    expect(s().pausa?.estado).toBe('esperando');
    expect(s().alertasCarlos[0].tipo).toBe('pausa');
  });

  it('E3: pago a una cuenta de siempre pasa sin frenos', () => {
    s().recibirMensaje('E3');
    s().abrirEnviar();
    s().confirmarEnvio();
    expect(s().pantallaRosa).toBe('pagado');
    expect(s().pagoLibre).toBe(true);
  });

  it('Compartir captura desde el chat abre Belo con el veredicto', async () => {
    s().compartirConBelo();
    await vi.runAllTimersAsync();
    expect(s().appRosa).toBe('belo');
    expect(s().pantallaRosa).toBe('veredicto');
  });

  it('Sin pago en juego, «No soy yo» también le muestra el aviso verde a Rosa', async () => {
    s().compartirConBelo();
    await vi.runAllTimersAsync();
    s().carlosResponde('no_soy_yo');
    expect(s().pantallaRosa).toBe('bloqueado');
    expect(s().cierre?.montoUSD).toBe(0);
  });
});
