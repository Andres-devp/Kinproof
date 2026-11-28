import type { Metadata, Viewport } from 'next';
import { Geist_Mono } from 'next/font/google';
import { Toaster } from 'sonner';
import './globals.css';

const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

/** Cabinet Grotesk + Satoshi desde Fontshare (gratis para uso comercial). */
const FONTSHARE = 'https://api.fontshare.com/v2/css?f[]=cabinet-grotesk@500,700,800&f[]=satoshi@400,500,700,900&display=swap';

export const metadata: Metadata = {
  title: 'Kinproof · ¿Eres tú?',
  description:
    'Escudo antiestafa para quien recibe remesas: usa a la familia verificada como prueba justo antes de pagar. Demo para el reto Plata sin Fronteras (Belo), Hackathon 30X.',
  openGraph: {
    title: 'Kinproof · ¿Eres tú?',
    description: 'Tu billetera sabe quién es tu familia de verdad. El mismo mensaje, dos veredictos.',
  },
};

export const viewport: Viewport = { themeColor: '#f2efe9', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className={`${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTSHARE} />
      </head>
      {/* suppressHydrationWarning: extensiones del navegador inyectan atributos en <body> antes de que React hidrate */}
      <body className="min-h-full font-sans" suppressHydrationWarning>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            style: { fontFamily: 'Satoshi, sans-serif', borderRadius: 12, border: '1px solid #d6cfc2', background: '#fff', color: '#121212' },
          }}
        />
      </body>
    </html>
  );
}
