'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  CalendarCheck2,
  CreditCard,
  FileEdit,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  MessageSquareHeart,
  Tag,
  UserCircle2,
} from 'lucide-react';

export function PainelNav({
  pendingBookings,
  newMessages,
}: {
  pendingBookings: number;
  newMessages: number;
}) {
  const pathname = usePathname();

  const items = [
    { href: '/painel', label: 'Visão Geral', icon: LayoutDashboard, badge: 0 },
    { href: '/painel/anuncio', label: 'Meu Anúncio', icon: FileEdit, badge: 0 },
    { href: '/painel/midia', label: 'Fotos & Mídia', icon: ImageIcon, badge: 0 },
    {
      href: '/painel/agendamento',
      label: 'Agendamento',
      icon: CalendarCheck2,
      badge: pendingBookings,
    },
    { href: '/painel/mensagens', label: 'Mensagens', icon: Inbox, badge: newMessages },
    { href: '/painel/cupons', label: 'Cupons', icon: Tag, badge: 0 },
    {
      href: '/painel/avaliacoes',
      label: 'Avaliações',
      icon: MessageSquareHeart,
      badge: 0,
    },
    { href: '/painel/metricas', label: 'Métricas', icon: BarChart3, badge: 0 },
    { href: '/painel/assinatura', label: 'Plano & Pagamento', icon: CreditCard, badge: 0 },
    { href: '/painel/perfil', label: 'Meu Perfil', icon: UserCircle2, badge: 0 },
  ];

  return (
    <nav className="flex flex-wrap gap-1.5 rounded-2xl border border-hairline bg-surface p-2.5 lg:flex-col">
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === '/painel'
            ? pathname === '/painel'
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? 'bg-brand-primary text-white'
                : 'text-ink-strong hover:bg-subtle hover:text-brand-primary'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-brand-primary'}`}
              />
              <span>{item.label}</span>
            </span>
            {item.badge > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-brand-accent/20 text-[#8A5B17]'
                }`}
              >
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
