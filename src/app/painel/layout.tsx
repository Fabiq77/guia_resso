import Link from 'next/link';
import { ExternalLink, LogOut, ShieldCheck } from 'lucide-react';
import { PainelNav } from '@/components/painel/painel-nav';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';

export const dynamic = 'force-dynamic';

export default async function PainelLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, profile } = await getAuthenticatedProfile();
  const { pendingBookingsCount, newMessagesCount } = await getAdvertiserWorkspace(profile.id);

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
          <PainelNav
            pendingBookings={pendingBookingsCount}
            newMessages={newMessagesCount}
          />
        </aside>

        <main className="min-w-0 lg:col-span-9">{children}</main>
      </div>
    </div>
  );
}
