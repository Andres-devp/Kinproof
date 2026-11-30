import { beforeEach, describe, expect, it, vi } from 'vitest';
import { contactoParaLlamar, useDemo } from '../lib/store';

vi.mock('sonner', () => ({ toast: Object.assign(() => {}, { success: () => {}, error: () => {} }) }));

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
    expect(s().cierre).toEqual({ montoUSD: 120, por: 'familia', quien: 'Carlos', via: 'app' });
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

  it('Rosa llama a Carlos desde el veredicto: le suena a Carlos, contesta, y al colgar se frena el pago', async () => {
    s().abrirEnviar();
    s().confirmarEnvio();
    const p = s().analizar();
    await vi.runAllTimersAsync();
    await p;
    s().llamarVerificado();
    expect(s().llamadaFamiliar).toMatchObject({ de: 'rosa', estado: 'sonando', contacto: { nombre: 'Carlos' } });
    s().contestarFamiliar();
    expect(s().llamadaFamiliar?.estado).toBe('conectada');
    s().colgarFamiliar();
    expect(s().pantallaRosa).toBe('bloqueado');
    expect(s().cierre).toMatchObject({ quien: 'Carlos', via: 'llamada', montoUSD: 120 });
  });

  it('Carlos llama a mamá con una alerta pendiente: al contestar y colgar, se frena el pago', async () => {
    s().abrirEnviar();
    s().confirmarEnvio();
    s().pagoSinMensaje();
    s().carlosLlamaAMama();
    expect(s().llamadaFamiliar).toMatchObject({ de: 'carlos', confirmaEstafa: true });
    s().contestarFamiliar();
    s().colgarFamiliar();
    expect(s().pantallaRosa).toBe('bloqueado');
  });

  it('E5 celular robado: ámbar, manda a llamar a Ana, Face ID bloquea al ladrón y Ana confirma', async () => {
    s().recibirMensaje('E5');
    s().abrirEnviar();
    expect(s().pago).toMatchObject({ montoUSD: 150, cuentaConocida: false });
    s().confirmarEnvio();
    expect(s().pantallaRosa).toBe('revision');
    const p = s().analizar();
    await vi.runAllTimersAsync();
    await p;
    const v = s().veredicto!;
    expect(v.riesgo).toBe('ambar');
    expect(v.familiarVerificado).toBe('carlos');
    expect(v.titulo).toBe('Es el número de Carlos, pero cuidado');
    expect(v.acciones).toContain('preguntar_clave');
    expect(contactoParaLlamar(s()).nombre).toBe('Ana');
    s().pagarIgual();
    s().carlosResponde('si_soy_yo'); // el ladrón intenta aprobar
    expect(s().pausa?.estado).toBe('esperando');
    expect(s().saldoRosaUSD).toBe(186.4);
    s().llamarVerificado();
    await vi.advanceTimersByTimeAsync(2000);
    expect(s().llamadaFamiliar?.estado).toBe('conectada');
    s().colgarFamiliar();
    expect(s().cierre).toMatchObject({ quien: 'Ana', via: 'llamada', montoUSD: 150 });
  });

  it('Estafa por llamada: si Rosa intenta pagar mientras habla, primero sale «Cuelga primero»', async () => {
    s().simularLlamada();
    s().contestarLlamada();
    await vi.advanceTimersByTimeAsync(1300);
    s().abrirEnviar();
    s().confirmarEnvio();
    expect(s().intervencion).toBe(true);
    s().cerrarIntervencion();
    expect(s().pantallaRosa).toBe('revision');
  });

  it('Sin pago en juego, «No soy yo» también le muestra el aviso verde a Rosa', async () => {
    s().compartirConBelo();
    await vi.runAllTimersAsync();
    s().carlosResponde('no_soy_yo');
    expect(s().pantallaRosa).toBe('bloqueado');
    expect(s().cierre?.montoUSD).toBe(0);
  });
});
