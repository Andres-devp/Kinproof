import Link from 'next/link';
import { ArrowDown, BellRing, MessageSquareWarning, ShieldCheck } from 'lucide-react';

/** Mini ilustración del momento wow: el mismo texto, dos remitentes, dos veredictos. */
function DosVeredictos() {
  const filas = [
    { numero: '+58 412 555 0199', nota: 'Número nuevo, nunca le había escrito', veredicto: 'Ese no es Carlos', color: 'bg-rojo' },
    { numero: '+56 9 8123 4567', nota: 'El número de Carlos desde 2023', veredicto: 'Es Carlos de verdad', color: 'bg-verde' },
  ];
  return (
    <figure className="overflow-hidden rounded-[20px] border border-linea bg-white shadow-[0_24px_50px_-35px_rgb(0_0_0/0.45)]">
      <figcaption className="border-b border-linea px-5 py-3 font-mono text-[11px] uppercase tracking-[0.08em] text-tinta-3">
        El mismo mensaje, dos veredictos
      </figcaption>
      <blockquote className="border-b border-linea bg-chat px-5 py-4 text-[17px] font-medium leading-snug">
        «Mami, soy Carlos. Me robaron el teléfono y este es mi número nuevo. Mándame 120 dólares por pago móvil, porfa no le digas a nadie.»
      </blockquote>
      {filas.map((f) => (
        <div key={f.numero} className="flex items-center gap-4 border-b border-linea px-5 py-3.5 last:border-b-0">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[13px] font-medium">Si llega desde {f.numero}</p>
            <p className="text-[13px] text-tinta-2">{f.nota}</p>
          </div>
          <span className={`shrink-0 rounded-[10px] px-3 py-1.5 text-[14px] font-bold text-white ${f.color}`}>{f.veredicto}</span>
        </div>
      ))}
    </figure>
  );
}

const PASOS = [
  {
    icono: MessageSquareWarning,
    titulo: 'Llega un pedido de plata',
    texto: 'Por chat, desde un número nuevo, con prisa y pidiendo secreto. Rosa abre Belo para pagar. Como la cuenta es nueva, Kinproof frena el pago y le pide la captura del chat.',
  },
  {
    icono: ShieldCheck,
    titulo: 'Kinproof lo compara con su familia',
    texto:
      'La IA lee el mensaje y las reglas lo revisan contra lo que la billetera ya sabe: el número de cada hijo, lo que le envían y a quién le paga siempre. En 2 segundos: verde, ámbar o rojo, con 3 pruebas y en voz alta.',
  },
  {
    icono: BellRing,
    titulo: 'La familia frena el pago',
    texto: 'Si igual quiere pagarle a una cuenta nueva, entra una pausa que Rosa misma eligió y su hijo recibe la alerta. Con un toque en «No soy yo», el pago se bloquea.',
  },
];

export function Intro() {
  return (
    <section className="mx-auto w-full max-w-[1320px] px-4 lg:px-6">
      <div className="grid items-center gap-10 py-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-14">
        <div>
          <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-cobalto">Una función para Belo · Reto Plata sin Fronteras</p>
          <h1 className="mt-4 font-display text-[44px] font-extrabold leading-[0.95] tracking-[-0.035em] sm:text-[60px] lg:text-[68px]">
            La estafa de “mamá, cambié de número” se acaba aquí.
          </h1>
          <p className="mt-6 max-w-xl text-[18px] font-medium leading-relaxed text-tinta-2">
            Millones de mamás en Latinoamérica reciben remesas de hijos que migraron. Cuando les piden plata urgente desde un número nuevo, Kinproof
            revisa si de verdad viene de su familia y se lo dice en voz alta, <strong className="text-tinta">antes de pagar</strong>.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#demo"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-[14px] bg-tinta px-6 text-[17px] font-bold text-white transition hover:bg-black"
            >
              Probar la demo <ArrowDown className="size-4" aria-hidden />
            </a>
            <Link
              href="/como-funciona"
              className="inline-flex min-h-[52px] items-center rounded-[14px] border border-tinta/20 bg-white px-6 text-[17px] font-bold transition hover:border-tinta/50"
            >
              Cómo funciona por dentro
            </Link>
          </div>
        </div>
        <DosVeredictos />
      </div>

      <div className="border-t border-tinta pt-6">
        <p className="font-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-tinta-3">Así funciona</p>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {PASOS.map((p, i) => (
            <li key={p.titulo} className="rounded-[18px] border border-linea bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-[12px] bg-tinta text-white">
                  <p.icono className="size-5" aria-hidden />
                </span>
                <span className="font-display text-[34px] font-extrabold leading-none text-linea">{i + 1}</span>
              </div>
              <h3 className="mt-4 font-display text-[23px] font-extrabold leading-tight tracking-[-0.01em]">{p.titulo}</h3>
              <p className="mt-2 text-[15.5px] font-medium leading-relaxed text-tinta-2">{p.texto}</p>
            </li>
          ))}
        </ol>
        <p className="mt-5 flex items-start gap-2 text-[15px] font-medium text-tinta-2">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-verde" aria-hidden />
          <span>
            <strong className="text-tinta">La IA nunca mueve plata.</strong> Solo puede frenar: las reglas deciden y la familia confirma. Datos de la
            demo 100% sintéticos.
          </span>
        </p>
      </div>
    </section>
  );
}
