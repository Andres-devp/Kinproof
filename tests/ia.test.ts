import { describe, expect, it } from 'vitest';
import { extraerJSON, iaConfigurada } from '../lib/ia';

describe('proveedor de IA intercambiable', () => {
  it('sin ninguna key devuelve null (modo respaldo)', () => {
    expect(iaConfigurada({})).toBeNull();
  });

  it('detecta NVIDIA por su key y usa un modelo con visión por defecto', () => {
    const ia = iaConfigurada({ NVIDIA_API_KEY: 'nvapi-test' })!;
    expect(ia.proveedor).toBe('nvidia');
    expect(ia.modeloId).toContain('-vl-');
    expect(ia.opciones).toBeDefined();
    expect(ia.salidaEstructurada).toBe(false);
  });

  it('respeta AI_PROVIDER y AI_MODEL', () => {
    const ia = iaConfigurada({
      AI_PROVIDER: 'anthropic',
      AI_MODEL: 'claude-sonnet-5-5',
      ANTHROPIC_API_KEY: 'x',
      NVIDIA_API_KEY: 'y',
    })!;
    expect(ia.proveedor).toBe('anthropic');
    expect(ia.modeloId).toBe('claude-sonnet-5-5');
    expect(ia.salidaEstructurada).toBe(true);
  });

  it('si AI_PROVIDER apunta a un proveedor sin key, no inventa uno', () => {
    expect(iaConfigurada({ AI_PROVIDER: 'openai', NVIDIA_API_KEY: 'y' })).toBeNull();
  });

  it('extrae el JSON aunque venga con ``` o texto alrededor', () => {
    expect(extraerJSON('Claro:\n```json\n{"a": 1}\n```')).toEqual({ a: 1 });
    expect(() => extraerJSON('no hay json')).toThrow();
  });
});
