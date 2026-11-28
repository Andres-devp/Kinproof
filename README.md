# 🛡️ Kinproof: "¿Eres tú?"

**Belo sabe quién es tu familia de verdad.** Un escudo antiestafa para quien recibe remesas, que usa a la familia verificada como prueba justo en el segundo antes de pagar.

▶️ **Demo:** _(link de Vercel)_ · 🎬 **Pitch (3 min):** _(link)_ · Reto **Plata sin Fronteras** (Belo) · Hackathon 30X × Makers 2026

> Kinproof es un concepto de función para Belo. No es un producto oficial de Belo. **Todos los datos son sintéticos.**

## El problema

"Mamá, cambié de número, mándame plata urgente". Ahora con voz clonada por IA. A una mamá en Venezuela (remesa promedio ~US$80/mes) le quita en un minuto 1–2 meses de comida. En Argentina, 9 de cada 10 mayores de 60 ya recibieron intentos de fraude digital.

Los detectores genéricos preguntan **"¿esto parece estafa?"**. Ninguno sabe quién es tu hijo de verdad.

## La idea

Kinproof pregunta **"¿esto viene de tu familia de verdad?"**, y eso solo lo puede responder una billetera que ya sabe quién te manda plata, desde qué número y dispositivo, y a qué cuentas pagas siempre.

**El mismo mensaje, dos veredictos:** "Mamá, me robaron el teléfono, mándame US$120 a este pago móvil" desde un número nuevo sale **rojo** ("Mi amor, ese no es Carlos"). Desde el número verificado de Carlos, sale **verde**.

## Cómo funciona

1. **Extraer:** Claude (texto o captura, con visión) convierte el mensaje en hechos estructurados (JSON validado con Zod).
2. **Decidir:** un motor de reglas determinístico ([`lib/reglas.ts`](lib/reglas.ts), con tests) compara esos hechos con el grafo familiar: teléfonos y dispositivos verificados, envíos previos, cuentas de siempre.
3. **Explicar:** Claude le habla a Rosa con cariño, solo con las pruebas que encontraron las reglas. Se lee en voz alta.
4. **Confirmar:** si Rosa igual quiere pagar a una cuenta nueva, entra la **pausa de cuidado** (una regla que ella eligió) y su guardián confirma o bloquea con un toque.

> **La IA solo puede agregar fricción, nunca mover ni liberar plata.** Riesgo final = `max(riesgo_reglas, riesgo_IA)`: aunque alguien manipule al modelo con prompt injection, el peor caso es una alerta de más.

```
 Teléfono de Rosa            /api/escudo (Next.js en Vercel)              Teléfono de Carlos
 ┌──────────────┐ mensaje  ┌─────────────────────────────────────┐
 │ [¿Eres tú?]  │ ───────▶ │ 1. EXTRAER  Claude → JSON (Zod)     │
 │              │          │ 2. DECIDIR  reglas vs grafo familiar│
 │ veredicto  ◀─┼───────── │    riesgo = max(reglas, IA)         │
 │ + 3 pruebas  │          │ 3. EXPLICAR Claude, tono cálido     │
 │ + voz        │          └─────────────────────────────────────┘
 │ [Pagar igual]│── pausa de cuidado (regla de Rosa) ───────────▶  🔔 [No soy yo]
 └──────────────┘
 BeloAdapter: getFamilyGraph · authorizePayment (approve/hold) · holdPayment · notifyGuardian
```

## Pruébalo en 30 segundos

1. Abre la demo → en el teléfono de Rosa toca **"¿Eres tú?"**.
2. Toca **"Pregúntale algo que solo Carlos sabe"**: el impostor no conoce a la perrita de la familia.
3. Toca **"Pagar igual"** → pausa de cuidado. En el teléfono de Carlos toca **"No soy yo"** → 🛡️ US$120 protegidos.
4. En el panel del presentador envía **E2 · Carlos real** → verde: "Es Carlos de verdad".
5. **Prueba el tuyo:** pega un mensaje o sube una captura de WhatsApp.

Extras: **E4 · Llamada** simula una llamada en curso ("Cuelga primero"), y **E3** muestra un pedido legítimo a una cuenta de siempre.

## Integración con Belo

[`lib/belo-adapter.ts`](lib/belo-adapter.ts) sigue el modelo de la API B2B de Belo:

- El grafo familiar sale de lo que Belo ya tiene: belotags, historial de envíos, teléfonos y dispositivos verificados por KYC.
- Kinproof corre en el hook de **autorización en tiempo real**: si las reglas dicen `hold`, Belo retiene el pago y notifica al guardián por webhook firmado.
- En Venezuela, Rosa paga por **pago móvil**, el riel que Belo ya opera allí y donde ocurre la estafa. El flujo es agnóstico al corredor.
- Ahorro comunicado solo como "comisión 0% vs ~6% de una remesadora" (tasa USDT/CLP en vivo desde CriptoYa, con snapshot de respaldo).

**Piloto sugerido:** usuarios que envían a sus padres. **Métrica:** dólares de fraude evitados.

## Compliance

- **La IA nunca mueve, aprueba ni libera fondos.** Solo agrega alertas o pausas.
- **Pausa de cuidado = regla que Rosa aceptó** ("pagos a cuentas nuevas > US$50 esperan a mi guardián hasta 15 min"). Sin veto permanente: pasado el tiempo, Rosa sigue con una segunda confirmación.
- **Titularidad:** Rosa es la titular con KYC propio; Carlos es su guardián designado, no el dueño.
- **Datos:** todos sintéticos. Las capturas se analizan y no se guardan.

## Robustez de la demo

- Sin login ni landing: `/` abre directo la demo con dos teléfonos (en móvil, pestañas Rosa | Carlos).
- E1–E3 usan respuestas precargadas (mismas reglas, instantáneas). El interruptor "E1–E3 en vivo con Claude" fuerza la llamada real.
- **Sin `ANTHROPIC_API_KEY` o si la API falla**, "Prueba el tuyo" cae a un extractor de patrones local ([`lib/extraccion-local.ts`](lib/extraccion-local.ts)) y la UI lo marca como "Modo respaldo". La demo nunca se rompe.
- Rate limit de 15 req/min por IP en `/api/escudo`.

## Stack

Next.js 16 (App Router, Turbopack) · Vercel AI SDK v7 (`generateText` + `Output.object`) · Claude Haiku 5.5 · Zod · Zustand · Tailwind CSS v4 · motion · Vitest · Vercel

**Diseño:** tipografías Cabinet Grotesk + Satoshi de [Fontshare](https://www.fontshare.com) · íconos [Lucide](https://lucide.dev) · paleta armada en [Coolors](https://coolors.co/f2efe9-121212-2340f5-0f8a4b-db8a00-d63a2f) y probada en [Realtime Colors](https://www.realtimecolors.com). Interfaz de Rosa pensada para personas mayores: texto de 17–19 px, áreas táctiles de 56 px o más y como mucho dos acciones principales por pantalla.

## Voz (ElevenLabs)

Kinproof le habla a Rosa con una voz en español latino de ElevenLabs ("Lucy", cálida y natural; configurable con `ELEVENLABS_VOICE_ID`):

1. **Frases del guion pregrabadas** en `public/audio/` (`npm run voces`): la demo pública suena con ElevenLabs sin gastar créditos por visita.
2. **Cualquier otra frase** (p. ej. "Prueba el tuyo") se genera en vivo con `/api/voz`. La API key vive solo en el servidor.
3. Si no hay key o ElevenLabs falla, cae a la voz del navegador (`speechSynthesis`). El subtítulo siempre está visible.

## Correr local

```bash
npm install
cp .env.example .env.local   # pon ANTHROPIC_API_KEY y ELEVENLABS_API_KEY (ambas opcionales: sin ellas hay respaldo)
npm run voces                # pregraba las frases del guion con ElevenLabs (una vez)
npm run dev                  # http://localhost:3000
npm test                     # tests del motor de reglas
```

## Estructura

```
app/
  page.tsx                 demo: teléfono de Rosa + teléfono de Carlos + panel del presentador
  como-funciona/page.tsx   arquitectura y compliance
  api/escudo/route.ts      extraer (Claude) → decidir (reglas) → explicar (Claude)
  api/tasas/route.ts       proxy USDT/CLP con caché de 60 s y respaldo
lib/
  reglas.ts                motor de reglas puro (el corazón)
  familia.ts               grafo familiar sintético
  escenarios.ts            mensajes E1–E3 y veredictos precargados
  extraccion-local.ts      extractor de respaldo sin IA
  veredicto.ts             títulos, acciones y explicación de respaldo
  store.ts                 estado compartido entre los dos teléfonos (Zustand)
  belo-adapter.ts          contrato con la API B2B de Belo (mock)
tests/reglas.test.ts       15 tests (E1 rojo, E2 verde, la IA no puede bajar el riesgo, prompt injection…)
```

## Roadmap

Vaca familiar entre países · sobres con propósito · historial de remesas para crédito · app nativa con detección de llamadas (Android `TelephonyCallback` / iOS `CXCallObserver`) · corredores CL→CO/BO.

## Licencia

MIT
