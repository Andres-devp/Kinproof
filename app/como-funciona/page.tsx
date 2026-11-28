import type { Metadata } from 'next';
import Link from 'next/link';
import { DiagramaArquitectura } from '@/components/diagrama';
import { Logo } from '@/components/logo';

export const metadata: Metadata = { title: 'Cómo funciona · Kinproof' };

const PIPELINE = [
  { n: '01', titulo: 'Extraer', quien: 'IA intercambiable · NVIDIA, Claude, OpenAI…', texto: 'Convierte el mensaje o la captura en hechos (JSON validado con Zod): quién dice ser, número, monto, cuenta, urgencia, secreto.' },
  { n: '02', titulo: 'Decidir', quien: 'Motor de reglas · TypeScript puro con tests', texto: 'Compara los hechos con el grafo familiar verificado: teléfonos y dispositivos, envíos previos, cuentas de siempre. Riesgo = max(reglas, IA).', fuerte: true },
  { n: '03', titulo: 'Explicar', quien: 'IA', texto: 'Le habla a Rosa con cariño usando SOLO las pruebas que encontraron las reglas. No puede cambiar el veredicto.' },
  { n: '04', titulo: 'Confirmar', quien: 'Humanos', texto: 'Si Rosa igual quiere pagar a una cuenta nueva, su guardián confirma o bloquea. La regla la eligió ella y nunca es un veto permanente.' },
];

const COMPLIANCE = [
  ['La IA nunca mueve, aprueba ni libera fondos', 'Solo agrega fricción (alertas o pausas). Si alguien hace prompt injection, el peor caso es una alerta de más: el riesgo final es el máximo entre reglas e IA.'],
  ['Pausa de cuidado = regla que Rosa aceptó', '«Los pagos a beneficiarios nuevos de más de US$50 esperan a mi guardián hasta 15 min.» Pasado el tiempo, Rosa sigue con una segunda confirmación.'],
  ['Titularidad', 'Rosa es la titular, con KYC propio. Carlos es su guardián designado (figura de «contacto de confianza»), no el dueño de la cuenta.'],
  ['Rieles', 'En Venezuela, Rosa paga por pago móvil, el riel que Belo ya opera allí y justo donde ocurre la estafa. El flujo es agnóstico al corredor.'],
  ['Datos y privacidad', 'Todos los datos de la demo son sintéticos. Las capturas se analizan y no se guardan; en producción, on-device o con retención cero.'],
];

const CIFRAS = [
  { dato: '9/10', texto: 'mayores de 60 en Argentina ya estuvieron expuestos a intentos de fraude digital.', fuente: 'Perfil', url: 'https://www.perfil.com/noticias/sociedad/9-de-cada-10-adultos-mayores-son-blanco-de-estafas-digitales-modof.phtml' },
  { dato: 'US$80', texto: 'es la remesa promedio al mes a Venezuela: una sola estafa son 1–2 meses de comida.', fuente: 'La Patilla', url: 'https://lapatilla.com/2026/05/13/asdrubal-oliveros-remesas-en-venezuela-alcanzan-los-cuatro-mil-millones-de-dolares/' },
  { dato: '0% vs 6%', texto: 'comisión de un envío en Belo frente al costo promedio de enviar remesas a la región.', fuente: 'Banco Mundial RPW', url: 'https://remittanceprices.worldbank.org' },
];

const Rotulo = ({ children }: { children: React.ReactNode }) => (
  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-tinta-3">{children}</p>
);

export default function ComoFunciona() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-6">
      <header className="flex items-center justify-between border-b border-linea pb-4">
        <Link href="/">
          <Logo />
        </Link>
        <Link href="/" className="text-[14px] font-bold underline decoration-tinta/30 underline-offset-4">
          ← Volver a la demo
        </Link>
      </header>

      <section className="grid gap-8 py-14 md:grid-cols-[1.3fr_1fr] md:items-end">
        <h1 className="font-display text-[48px] font-extrabold leading-[0.92] tracking-[-0.035em] sm:text-[68px]">
          La IA extrae y explica. Las reglas deciden. <span className="text-cobalto">Los humanos confirman.</span>
        </h1>
        <p className="text-[17px] leading-relaxed text-tinta-2">
          Los detectores genéricos preguntan «¿esto parece estafa?». Kinproof pregunta «¿esto viene de tu familia de verdad?», y eso solo lo puede
          responder una billetera que sabe quién te manda plata, desde qué número y a quién le pagas siempre.
        </p>
      </section>

      <section className="mb-16 grid border-y border-tinta sm:grid-cols-3">
        {CIFRAS.map((c) => (
          <div key={c.dato} className="border-b border-linea p-5 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
            <p className="font-display text-[54px] font-extrabold leading-none tracking-[-0.04em]">{c.dato}</p>
            <p className="mt-3 text-[15px] leading-snug">{c.texto}</p>
            <a href={c.url} target="_blank" rel="noreferrer" className="mt-3 inline-block font-mono text-[10.5px] uppercase tracking-wide text-tinta-3 underline decoration-tinta/20 underline-offset-4 hover:text-tinta">
              Fuente: {c.fuente}
            </a>
          </div>
        ))}
      </section>

      <section>
        <Rotulo>El recorrido de un mensaje</Rotulo>
        <ol className="mt-3 grid border-t border-tinta sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE.map((p) => (
            <li key={p.n} className={`border-b border-linea p-5 sm:border-r ${p.fuerte ? 'bg-tinta text-white' : ''}`}>
              <p className={`font-mono text-[12px] ${p.fuerte ? 'text-white/60' : 'text-tinta-3'}`}>{p.n}</p>
              <p className="mt-6 font-display text-[30px] font-extrabold leading-none tracking-[-0.02em]">{p.titulo}</p>
              <p className={`mt-1 text-[12.5px] ${p.fuerte ? 'text-white/70' : 'text-tinta-3'}`}>{p.quien}</p>
              <p className={`mt-4 text-[14.5px] leading-relaxed ${p.fuerte ? 'text-white/90' : 'text-tinta-2'}`}>{p.texto}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6">
          <DiagramaArquitectura />
        </div>
      </section>

      <section className="mt-16 grid gap-10 md:grid-cols-2">
        <div>
          <Rotulo>Integración con Belo</Rotulo>
          <h2 className="mt-2 font-display text-[32px] font-extrabold leading-none tracking-[-0.02em]">Va donde Belo ya autoriza pagos</h2>
          <ul className="mt-4 divide-y divide-linea border-y border-linea text-[15px] leading-relaxed text-tinta-2">
            <li className="py-3">El grafo familiar sale de lo que Belo ya tiene: belotags, historial de envíos y teléfonos/dispositivos verificados.</li>
            <li className="py-3">
              Kinproof corre en el hook de <strong className="text-tinta">autorización en tiempo real</strong> de la API B2B: si las reglas dicen{' '}
              <code className="font-mono text-[13px]">hold</code>, Belo retiene el pago y notifica al guardián por webhook.
            </li>
            <li className="py-3">
              Contrato en <code className="font-mono text-[13px]">lib/belo-adapter.ts</code>. Piloto sugerido: usuarios que envían a sus padres. Métrica:
              dólares de fraude evitados.
            </li>
          </ul>
        </div>
        <div>
          <Rotulo>Contra la voz clonada</Rotulo>
          <h2 className="mt-2 font-display text-[32px] font-extrabold leading-none tracking-[-0.02em]">La IA copia la voz, no los recuerdos</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-tinta-2">
            La <strong className="text-tinta">clave familiar</strong> («¿cómo se llamaba la perrita de la casa de Valencia?») y el{' '}
            <strong className="text-tinta">número verificado</strong> son pruebas que el estafador no tiene. Con una llamada activa, Kinproof interviene:
            «Cuelga primero». En la app nativa se detecta con <code className="font-mono text-[13px]">TelephonyCallback</code> (Android) y{' '}
            <code className="font-mono text-[13px]">CXCallObserver</code> (iOS).
          </p>
        </div>
      </section>

      <section className="mt-16">
        <Rotulo>Compliance</Rotulo>
        <dl className="mt-3 border-t border-tinta">
          {COMPLIANCE.map(([t, d]) => (
            <div key={t} className="grid gap-1 border-b border-linea py-4 sm:grid-cols-[300px_1fr] sm:gap-8">
              <dt className="font-bold">{t}</dt>
              <dd className="text-[15px] leading-relaxed text-tinta-2">{d}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-12 border-t border-linea pt-5 text-[12.5px] text-tinta-3">
        Concepto para el reto Plata sin Fronteras (Belo) · Hackathon 30X × Makers 2026 · No es un producto oficial de Belo.
      </p>
    </div>
  );
}
