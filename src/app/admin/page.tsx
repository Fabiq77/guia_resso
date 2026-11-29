import Link from 'next/link';
import {
  AlertCircle,
  ArrowUpRight,
  Clock,
  DollarSign,
  Eye,
  Megaphone,
  MessageCircle,
  SearchX,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getAdminAnalyticsData } from '@/lib/admin/queries';
import { formatCurrencyBRL } from '@/lib/utils';
import type { ListingStatus } from '@/types/database';

export const dynamic = 'force-dynamic';

const FUNNEL_META: { key: ListingStatus; label: string; colorClass: string }[] = [
  { key: 'draft', label: 'Rascunho', colorClass: 'bg-ink-muted/40' },
  { key: 'pending_review', label: 'Aguardando curadoria', colorClass: 'bg-brand-accent' },
  { key: 'changes_requested', label: 'Ajustes solicitados', colorClass: 'bg-status-warning' },
  {
    key: 'approved_awaiting_payment',
    label: 'Aprovado (aguardando pagamento)',
    colorClass: 'bg-brand-primary/70',
  },
  { key: 'published', label: 'Publicado', colorClass: 'bg-status-success' },
  { key: 'paused', label: 'Pausado', colorClass: 'bg-ink-muted/60' },
  { key: 'expired', label: 'Expirado', colorClass: 'bg-status-danger/70' },
  { key: 'rejected', label: 'Recusado', colorClass: 'bg-status-danger' },
];

export default async function AdminAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ janela?: string }>;
}) {
  const sp = await searchParams;
  const days: 7 | 30 | 90 = sp.janela === '7' ? 7 : sp.janela === '90' ? 90 : 30;
  const data = await getAdminAnalyticsData(days);

  const maxDailyValue = Math.max(
    1,
    ...data.dailySeries.map((d) => Math.max(d.views, d.whatsapp))
  );
  const maxFunnel = Math.max(1, data.funnel.totalListings);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
            Analytics Executivo
          </h1>
          <p className="text-sm text-ink-muted">
            Funil de curadoria, receita confirmada, conversão no WhatsApp, Ads internos e lacunas de busca.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-hairline bg-surface p-1">
          {([7, 30, 90] as const).map((win) => (
            <Link
              key={win}
              href={`/admin?janela=${win}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
                days === win
                  ? 'bg-brand-primary text-white'
                  : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              {win} dias
            </Link>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="space-y-1.5 pt-5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Anúncios publicados</span>
              <ShieldCheck className="h-4 w-4 text-status-success" />
            </div>
            <p className="font-serif text-3xl font-semibold text-ink-strong tabular-nums">
              {data.funnel.published}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {data.funnel.courtesyActiveCount} cortesias · {data.funnel.pending_review} na fila
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1.5 pt-5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Receita confirmada</span>
              <DollarSign className="h-4 w-4 text-brand-primary" />
            </div>
            <p className="font-serif text-3xl font-semibold text-ink-strong tabular-nums">
              {formatCurrencyBRL(data.revenue.totalAuthorizedCents)}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {formatCurrencyBRL(data.revenue.periodAuthorizedCents)} nos últimos {days}d ·{' '}
              {data.revenue.activePaidSubscriptions} assinaturas pagas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1.5 pt-5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Cliques WhatsApp ({days}d)</span>
              <MessageCircle className="h-4 w-4 text-brand-primary" />
            </div>
            <p className="font-serif text-3xl font-semibold text-brand-primary tabular-nums">
              {data.events.whatsapp_click}
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {data.events.listing_view} visualizações · {data.events.whatsappConversionRate}% conv.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1.5 pt-5">
            <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
              <span>Ads &amp; Engajamento ({days}d)</span>
              <Megaphone className="h-4 w-4 text-brand-accent" />
            </div>
            <p className="font-serif text-3xl font-semibold text-ink-strong tabular-nums">
              {data.events.adCtr}% CTR
            </p>
            <p className="text-xs text-ink-muted tabular-nums">
              {data.events.ad_impression} impr. · {data.bookingsCount} agendas · {data.leadsCount} leads
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Funil + Série Diária */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <h2 className="font-serif text-lg font-semibold text-ink-strong">
                Funil de Curadoria
              </h2>
              <p className="text-xs text-ink-muted">
                Distribuição dos {data.funnel.totalListings} anúncios cadastrados
              </p>
            </div>
            <Link
              href="/admin/anuncios"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              Gerenciar fila
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {FUNNEL_META.map((stage) => {
              const count = data.funnel[stage.key];
              const pct = Math.round((count / maxFunnel) * 100);
              return (
                <div key={stage.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-strong">{stage.label}</span>
                    <span className="font-semibold text-ink-strong tabular-nums">{count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className={`h-full rounded-full ${stage.colorClass}`}
                      style={{ width: `${count > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <h2 className="font-serif text-lg font-semibold text-ink-strong">
                Visualizações vs. WhatsApp ({days} dias)
              </h2>
              <p className="text-xs text-ink-muted">
                Redes/site: {data.events.social_clicks} cliques · Cupons: {data.events.coupon_click} cliques
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-brand-primary/30" />
                Views
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-brand-primary" />
                WhatsApp
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div
              className="flex h-48 items-end gap-1 border-b border-hairline pb-2"
              role="img"
              aria-label="Gráfico diário de visualizações e cliques no WhatsApp"
            >
              {data.dailySeries.map((day) => {
                const vPct = Math.round((day.views / maxDailyValue) * 100);
                const wPct = Math.round((day.whatsapp / maxDailyValue) * 100);
                return (
                  <div
                    key={day.date}
                    title={`${day.label}: ${day.views} visualizações, ${day.whatsapp} WhatsApp`}
                    className="flex h-full flex-1 items-end justify-center gap-0.5"
                  >
                    <div
                      className="w-full max-w-[10px] rounded-t-sm bg-brand-primary/30"
                      style={{ height: `${day.views > 0 ? Math.max(6, vPct) : 2}%` }}
                    />
                    <div
                      className="w-full max-w-[10px] rounded-t-sm bg-brand-primary"
                      style={{ height: `${day.whatsapp > 0 ? Math.max(6, wPct) : 0}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-ink-muted tabular-nums">
              <span>{data.dailySeries[0]?.label}</span>
              <span>{data.dailySeries[Math.floor(data.dailySeries.length / 2)]?.label}</span>
              <span>{data.dailySeries[data.dailySeries.length - 1]?.label}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assinaturas a vencer + Top Anúncios */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-strong">
              <Clock className="h-4 w-4 text-status-warning" />
              Vencendo nos próximos 7 dias
            </h2>
          </CardHeader>
          <CardContent>
            {data.revenue.expiringSoon.length > 0 ? (
              <ul className="divide-y divide-hairline">
                {data.revenue.expiringSoon.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                    <div className="min-w-0">
                      <Link
                        href={`/profissional/${item.listingSlug}`}
                        className="block truncate font-medium text-ink-strong hover:text-brand-primary"
                      >
                        {item.listingTitle}
                      </Link>
                      <span className="text-xs text-ink-muted">
                        {item.kind === 'courtesy' ? 'Cortesia' : 'Assinatura'}
                      </span>
                    </div>
                    <Badge variant="warning" className="shrink-0 tabular-nums">
                      {new Date(item.expiresAt).toLocaleDateString('pt-BR')}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">
                Nenhuma assinatura ou cortesia com vencimento previsto nos próximos 7 dias.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-strong">
              <Eye className="h-4 w-4 text-brand-primary" />
              Top Anúncios por Cliques no WhatsApp ({days}d)
            </h2>
          </CardHeader>
          <CardContent>
            {data.topListings.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-hairline text-xs text-ink-muted">
                      <th className="pb-2 font-medium">Anúncio</th>
                      <th className="pb-2 text-right font-medium">Views</th>
                      <th className="pb-2 text-right font-medium">WhatsApp</th>
                      <th className="pb-2 text-right font-medium">Conv.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline tabular-nums">
                    {data.topListings.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-3">
                          <Link
                            href={`/profissional/${row.slug}`}
                            className="inline-flex items-center gap-1 font-medium text-ink-strong hover:text-brand-primary"
                          >
                            {row.title}
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                          <p className="text-xs text-ink-muted">{row.categoryName}</p>
                        </td>
                        <td className="py-2.5 text-right text-ink-muted">{row.views}</td>
                        <td className="py-2.5 text-right font-semibold text-brand-primary">
                          {row.whatsapp}
                        </td>
                        <td className="py-2.5 text-right text-ink-strong">{row.convRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-ink-muted">
                Ainda não há eventos de visualização ou cliques registrados neste período.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Categorias & Buscas sem Resultado */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="font-serif text-lg font-semibold text-ink-strong">
              Desempenho por Categoria
            </h2>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline text-xs text-ink-muted">
                    <th className="pb-2 font-medium">Categoria</th>
                    <th className="pb-2 text-right font-medium">Ativos</th>
                    <th className="pb-2 text-right font-medium">Views</th>
                    <th className="pb-2 text-right font-medium">WhatsApp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline tabular-nums">
                  {data.topCategories.map((cat) => (
                    <tr key={cat.id}>
                      <td className="py-2 pr-2 font-medium text-ink-strong">{cat.name}</td>
                      <td className="py-2 text-right text-ink-muted">{cat.publishedCount}</td>
                      <td className="py-2 text-right text-ink-muted">{cat.views}</td>
                      <td className="py-2 text-right font-semibold text-brand-primary">
                        {cat.whatsapp}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-strong">
              <SearchX className="h-4 w-4 text-status-warning" />
              Ranking de Buscas Sem Resultado ({days}d)
            </h2>
            <p className="text-xs text-ink-muted">
              Demanda real de visitantes sem cobertura no guia — use para captar novos anunciantes e criar pautas de SEO.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            {data.zeroResultSearches.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-hairline text-xs text-ink-muted">
                      <th className="pb-2 font-medium">Termo / Filtros</th>
                      <th className="pb-2 font-medium">Cidade</th>
                      <th className="pb-2 text-right font-medium">Buscas</th>
                      <th className="pb-2 text-right font-medium">Última vez</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline tabular-nums">
                    {data.zeroResultSearches.map((item) => (
                      <tr key={item.key}>
                        <td className="py-2 pr-3">
                          <span className="font-medium text-ink-strong">
                            {item.queryText || '—'}
                          </span>
                          {item.categorySlug && (
                            <span className="ml-2 rounded-md bg-subtle px-1.5 py-0.5 text-[11px] text-ink-muted">
                              {item.categorySlug}
                            </span>
                          )}
                        </td>
                        <td className="py-2 text-ink-muted">{item.city || 'Todas'}</td>
                        <td className="py-2 text-right font-semibold text-status-warning">
                          {item.count}
                        </td>
                        <td className="py-2 text-right text-xs text-ink-muted">
                          {new Date(item.lastSeen).toLocaleDateString('pt-BR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-hairline bg-canvas p-4 text-xs text-ink-muted">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
                <span>
                  Nenhuma busca sem resultado registrada neste período. Conforme visitantes filtrarem em{' '}
                  <code className="font-mono text-ink-strong">/ache-aqui</code>, as lacunas aparecerão aqui automaticamente.
                </span>
              </div>
            )}

            {data.topSearches.length > 0 && (
              <div className="border-t border-hairline pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Termos mais buscados no período
                </p>
                <div className="flex flex-wrap gap-2">
                  {data.topSearches.map((s) => (
                    <Badge key={s.queryText} variant="neutral" className="tabular-nums">
                      {s.queryText} · {s.count}x (média {s.avgResults} res.)
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
