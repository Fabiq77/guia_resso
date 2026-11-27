import Link from 'next/link';
import {
  BarChart3,
  CreditCard,
  ExternalLink,
  FileEdit,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MessageSquareHeart,
  ShieldCheck,
} from 'lucide-react';
import { getAuthenticatedProfile } from '@/lib/auth/session';

const NAV_ITEMS = [
  { href: '/painel', label: 'Visão Geral', icon: LayoutDashboard },
  { href: '/painel/anuncio', label: 'Meu Anúncio', icon: FileEdit },
  { href: '/painel/midia', label: 'Fotos & Mídia', icon: ImageIcon },
  { href: '/painel/assinatura', label: 'Plano & Pagamento', icon: CreditCard },
  { href: '/painel/avaliacoes', label: 'Avaliações', icon: MessageSquareHeart },
  { href: '/painel/metricas', label: 'Métricas', icon: BarChart3 },
];

export default async function PainelLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, profile } = await getAuthenticatedProfile();

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-hairline bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/painel" className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary font-serif text-lg font-semibold text-white">
              R
            </span>
            <div>
              <p className="font-serif text-base font-semibold text-ink-strong">
                Painel do Anunciante
              </p>
              <p className="text-xs text-ink-muted">
                {profile.full_name} · {user.email}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            {profile.role === 'admin' && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-accent/40 bg-brand-accent/10 px-3 py-1.5 text-xs font-semibold text-[#8A5B17]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-1.5 text-xs font-medium text-ink-strong hover:bg-subtle"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ver Guia
            </Link>
            <form action="/auth/sair" method="POST">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-status-danger cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="flex flex-wrap gap-1.5 rounded-2xl border border-hairline bg-surface p-2.5 lg:flex-col">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-strong transition-colors hover:bg-subtle hover:text-brand-primary"
                >
                  <Icon className="h-4 w-4 shrink-0 text-brand-primary" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 lg:col-span-9">{children}</main>
      </div>
    </div>
  );
}
