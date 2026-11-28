import Link from 'next/link';
import { Demo } from '@/components/demo';
import { Intro } from '@/components/intro';
import { Logo } from '@/components/logo';

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-6 px-4 py-4 lg:px-6 lg:py-5">
        <div className="flex items-center gap-5">
          <Logo />
          <span className="hidden border-l border-linea pl-5 text-[15px] font-bold text-tinta md:inline">Belo sabe quién es tu familia de verdad.</span>
        </div>
        <nav className="flex items-center gap-5 text-[13.5px]">
          <span className="hidden font-mono text-[11px] uppercase tracking-[0.08em] text-tinta-3 lg:inline">Plata sin Fronteras · Hackathon 30X</span>
          <Link href="/como-funciona" className="font-bold underline decoration-tinta/30 underline-offset-4 hover:decoration-tinta">
            Cómo funciona →
          </Link>
        </nav>
      </header>
      <main className="flex-1 pb-10">
        <Intro />
        <div id="demo" className="mx-auto mt-14 w-full max-w-[1320px] scroll-mt-4 px-4 pt-10 lg:px-6">
          <div className="border-t border-tinta" />
        </div>
        <div className="pt-8">
          <Demo />
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1320px] border-t border-linea px-6 py-5 text-[12px] text-tinta-3">
        Concepto de función para Belo hecho para el Hackathon 30X × Makers. No es un producto oficial de Belo. Todos los datos son sintéticos. ·{' '}
        <Link href="/como-funciona" className="underline">
          Arquitectura y compliance
        </Link>
      </footer>
    </div>
  );
}
