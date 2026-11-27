import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export const metadata: Metadata = {
  title: 'Links Oficiais',
  description: 'Acessos rápidos do Guia Comercial Ressonantes Quânticos.',
};

const QUICK_LINKS = [
  { href: '/ache-aqui', title: 'Buscar Profissionais (Ache Aqui)', sub: 'Encontre atendimento presencial ou online' },
  { href: '/quero-ser-anunciante', title: 'Quero ser Anunciante', sub: 'Planos, curadoria e benefícios' },
  { href: '/cupons', title: 'Cupons de Desconto', sub: 'Condições exclusivas dos anunciantes' },
  { href: '/blog', title: 'Blog & Artigos', sub: 'Conteúdos de desenvolvimento e bem-estar' },
  { href: '/contato', title: 'Fale com a Curadoria', sub: 'Suporte e parcerias' },
];

export default function LinksPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="text-center space-y-2">
        <Badge variant="accent">Ressonantes Quânticos</Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong">
          Acessos Rápidos
        </h1>
        <p className="text-sm text-ink-muted">
          Plataforma multissegmento com curadoria por confiança.
        </p>
      </div>

      <div className="mt-8 space-y-3">
        {QUICK_LINKS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center justify-between rounded-2xl border border-hairline bg-surface p-4 transition-transform duration-150 hover:-translate-y-0.5 hover:border-brand-primary/40"
          >
            <div>
              <p className="font-serif text-base font-semibold text-ink-strong">{item.title}</p>
              <p className="text-xs text-ink-muted">{item.sub}</p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-brand-primary" />
          </Link>
        ))}
      </div>
    </div>
  );
}
