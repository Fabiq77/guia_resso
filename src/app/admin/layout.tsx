import Link from 'next/link';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  CreditCard,
  ExternalLink,
  FolderTree,
  Inbox,
  LogOut,
  Megaphone,
  MessageSquareHeart,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { getAdminNavCounts } from '@/lib/admin/queries';
import { requireAdminPage } from '@/lib/auth/admin';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [{ user, profile }, counts] = await Promise.all([
    requireAdminPage(),
    getAdminNavCounts(),
  ]);

  const navItems = [
    { href: '/admin', label: 'Analytics', icon: BarChart3, badge: 0 },
    {
      href: '/admin/anuncios',
      label: 'Curadoria & Anúncios',
      icon: Briefcase,
      badge: counts.pendingListings,
    },
    { href: '/admin/campanhas', label: 'Campanhas & Ads', icon: Megaphone, badge: 0 },
    {
      href: '/admin/avaliacoes',
      label: 'Avaliações',
      icon: MessageSquareHeart,
      badge: counts.pendingReviews,
    },
    { href: '/admin/categorias', label: 'Categorias & Campos', icon: FolderTree, badge: 0 },
    { href: '/admin/planos', label: 'Planos & Limites', icon: CreditCard, badge: 0 },
    { href: '/admin/blog', label: 'Blog', icon: BookOpen, badge: 0 },
    { href: '/admin/cupons', label: 'Cupons', icon: Tag, badge: 0 },
    {
      href: '/admin/mensagens',
      label: 'Mensagens',
      icon: Inbox,
      badge: counts.recentMessages,
    },
  ];

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-hairline bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/admin" className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary font-serif text-lg font-semibold text-white">
              R
            </span>
            <div>
              <p className="flex items-center gap-1.5 font-serif text-base font-semibold text-ink-strong">
                Painel Administrativo
                <span className="inline-flex items-center gap-1 rounded-full border border-brand-accent/35 bg-brand-accent/15 px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#8A5B17]">
                  <ShieldCheck className="h-3 w-3" />
                  Curadoria
                </span>
              </p>
              <p className="text-xs text-ink-muted">
                {profile.full_name} · {user.email}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/painel"
              className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 py-1.5 text-xs font-medium text-ink-strong hover:bg-subtle"
            >
              Painel Anunciante
            </Link>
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

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav className="flex flex-wrap gap-1.5 rounded-2xl border border-hairline bg-surface p-2.5 lg:flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-strong transition-colors hover:bg-subtle hover:text-brand-primary"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 text-brand-primary" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span className="rounded-full bg-brand-accent/20 px-2 py-0.5 text-[11px] font-semibold text-[#8A5B17] tabular-nums">
                      {item.badge}
                    </span>
                  )}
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
