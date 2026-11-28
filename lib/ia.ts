/**
 * Proveedor de IA intercambiable. Kinproof no depende de un modelo: la IA solo extrae y explica,
 * las reglas deciden. Se configura con variables de entorno:
 *
 *   AI_PROVIDER = nvidia | anthropic | openai | groq | openrouter | google   (opcional: si falta, se
 *                 usa el primero que tenga key)
 *   AI_MODEL    = id del modelo (opcional: cada proveedor tiene uno por defecto)
 *
 * Keys: NVIDIA_API_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY,
 *       GOOGLE_GENERATIVE_AI_API_KEY. Solo se leen en el servidor.
 */
import { anthropic } from '@ai-sdk/anthropic';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import type { LanguageModel } from 'ai';

export type ProveedorId = 'nvidia' | 'anthropic' | 'openai' | 'groq' | 'openrouter' | 'google';

interface Definicion {
  nombre: string;
  envKey: string;
  modeloPorDefecto: string;
  /** Endpoint compatible con la API de OpenAI (todos menos Anthropic). */
  baseURL?: string;
  /** Si acepta json_schema nativo. Si no, pedimos JSON en el prompt y lo validamos con Zod. */
  salidaEstructurada: boolean;
  /** Opciones extra del proveedor (p. ej. apagar el razonamiento de Nemotron para responder rápido). */
  opciones?: Record<string, Record<string, unknown>>;
}

export const PROVEEDORES: Record<ProveedorId, Definicion> = {
  nvidia: {
    nombre: 'NVIDIA',
    envKey: 'NVIDIA_API_KEY',
    // Visión + lenguaje, para poder leer capturas de WhatsApp. Sin razonamiento: ~1,5 s por respuesta.
    modeloPorDefecto: 'nvidia/nemotron-3.5-super-vl-120b-a12b',
    baseURL: 'https://integrate.api.nvidia.com/v1',
    salidaEstructurada: false,
    opciones: { nvidia: { chat_template_kwargs: { enable_thinking: false } } },
  },
  anthropic: { nombre: 'Anthropic', envKey: 'ANTHROPIC_API_KEY', modeloPorDefecto: 'claude-haiku-5-5', salidaEstructurada: true },
  openai: { nombre: 'OpenAI', envKey: 'OPENAI_API_KEY', modeloPorDefecto: 'gpt-4o-mini', baseURL: 'https://api.openai.com/v1', salidaEstructurada: true },
  groq: { nombre: 'Groq', envKey: 'GROQ_API_KEY', modeloPorDefecto: 'meta-llama/llama-4-scout-17b-16e-instruct', baseURL: 'https://api.groq.com/openai/v1', salidaEstructurada: false },
  openrouter: { nombre: 'OpenRouter', envKey: 'OPENROUTER_API_KEY', modeloPorDefecto: 'google/gemini-2.5-flash', baseURL: 'https://openrouter.ai/api/v1', salidaEstructurada: false },
  google: {
    nombre: 'Google',
    envKey: 'GOOGLE_GENERATIVE_AI_API_KEY',
    modeloPorDefecto: 'gemini-2.5-flash',
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    salidaEstructurada: false,
  },
};

const ORDEN_AUTO: ProveedorId[] = ['nvidia', 'anthropic', 'openai', 'groq', 'openrouter', 'google'];

export interface IAConfigurada {
  proveedor: ProveedorId;
  nombreProveedor: string;
  modeloId: string;
  /** Etiqueta corta para la UI: "nvidia/nemotron-3.5-super-vl-120b-a12b" → "nemotron-3.5-super-vl-120b-a12b". */
  etiqueta: string;
  modelo: LanguageModel;
  salidaEstructurada: boolean;
  opciones?: Record<string, Record<string, unknown>>;
}

/** Devuelve la IA configurada, o null si no hay ninguna key (la demo sigue en modo respaldo). */
export function iaConfigurada(env: Record<string, string | undefined> = process.env): IAConfigurada | null {
  const pedido = env.AI_PROVIDER?.trim().toLowerCase() as ProveedorId | undefined;
  const id = pedido && pedido in PROVEEDORES ? pedido : ORDEN_AUTO.find((p) => env[PROVEEDORES[p].envKey]);
  if (!id) return null;
  const def = PROVEEDORES[id];
  const key = env[def.envKey];
  if (!key) return null;

  const modeloId = env.AI_MODEL?.trim() || def.modeloPorDefecto;
  const modelo: LanguageModel =
    id === 'anthropic'
      ? anthropic(modeloId)
      : createOpenAICompatible({ name: id, baseURL: def.baseURL!, apiKey: key, supportsStructuredOutputs: def.salidaEstructurada })(modeloId);

  return {
    proveedor: id,
    nombreProveedor: def.nombre,
    modeloId,
    etiqueta: modeloId.split('/').pop()!,
    modelo,
    salidaEstructurada: def.salidaEstructurada,
    // El razonamiento solo se apaga en los modelos Nemotron (otros modelos de NVIDIA no conocen ese parámetro).
    opciones: id === 'nvidia' && !modeloId.includes('nemotron') ? undefined : def.opciones,
  };
}

/** Saca el primer objeto JSON de una respuesta de texto (tolera ```json …``` y texto alrededor). */
export function extraerJSON(texto: string): unknown {
  const sinCercas = texto.replace(/```(?:json)?/gi, '');
  const inicio = sinCercas.indexOf('{');
  const fin = sinCercas.lastIndexOf('}');
  if (inicio === -1 || fin <= inicio) throw new Error('La IA no devolvió JSON');
  return JSON.parse(sinCercas.slice(inicio, fin + 1));
}
