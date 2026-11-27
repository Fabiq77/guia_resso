import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-fraunces',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Guia Comercial Ressonantes Quânticos — Curadoria por Confiança',
    template: '%s | Guia Ressonantes Quânticos',
  },
  description:
    'Plataforma multissegmento com curadoria por confiança para encontrar terapeutas, clínicas, advogados, imobiliárias, beleza, educação e serviços presenciais ou online.',
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Guia Comercial Ressonantes Quânticos',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${fraunces.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-canvas text-ink-strong antialiased">
        {children}
      </body>
    </html>
  );
}
