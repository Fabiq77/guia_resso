import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Lock,
  Megaphone,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserMetrics } from '@/lib/painel/metrics';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';

export const dynamic = 'force-dynamic';

function DeltaBadge({ val }: { val: number | null }) {
  if (val === null) return <span className="text-[11px] text-ink-muted">sem base anterior</span>;
  const positive = val >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums ${
        positive ? 'text-status-success' : 'text-status-danger'
      }`}
    >
      {positive ? (
        <ArrowUpRight className="h-3 w-3" />
      ) : (
        <ArrowDownRight className="h-3 w-3" />
      )}
      {positive ? '+' : ''}
      {val}% vs período ant.
    </span>
  );
}

export default async function PainelMetricasPage({
  searchParams,
}: {
  searchParams: Promise<{ janela?: string }>;
}) {
  const sp = await searchParams;
  const days: 7 | 30 | 90 = sp.janela === '7' ? 7 : sp.janela === '90' ? 90 : 30;

  const { profile } = await getAuthenticatedProfile();
  const { listing, entitlements } = await getAdvertiserWorkspace(profile.id);

  if (!listing) {
    return (
      <Card>
        <CardContent className="space-y-3 py-10 text-center">
          <h1 className="font-serif text-2xl font-semibold text-ink-strong">
            Métricas de Conversão
          </h1>
          <p className="text-sm text-ink-muted">
            Crie seu anúncio primeiro para começar a acompanhar visualizações e cliques.
          </p>
          <Link
            href="/painel/anuncio"
            className="inline-flex h-10 items-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white"
          >
            Criar Meu Anúncio
          </Link>
        </CardContent>
      </Card>
    );
  }

  const metrics = await getAdvertiserMetrics(listing.id, days);
  const isFull = entitlements.analytics_level === 'full';
  const maxDaily = Math.max(
    1,
    ...metrics.dailySeries.map((d) => Math.max(d.views, d.conversions))
  );

  const channels = [
    { label: 'WhatsApp', value: metrics.current.whatsapp },
    { label: 'Agendamentos confirmados/solicitados', value: metrics.current.bookingsCreated },
    { label: 'Cliques em Agenda externa', value: metrics.current.bookingClicks },
    { label: 'Leads por formulário', value: metrics.current.leads },
    { label: 'Telefone', value: metrics.current.phone },
    { label: 'Instagram', value: metrics.current.instagram },
    { label: 'Site externo', value: metrics.current.website },
    { label: 'Cupons copiados', value: metrics.current.coupons },
  ];
  const maxChannel = Math.max(1, ...channels.map((c) => c.value));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink-strong">
            Métricas &amp; Retorno
          </h1>
          <p className="text-sm text-ink-muted">
            Dados reais de visualizações, origens e conversões de{' '}
            <strong className="text-ink-strong">{listing.title}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-hairline bg-surface p-1">
            {([7, 30, 90] as const).map((win) => (
              <Link
                key={win}
                href={`/painel/metricas?janela=${win}`}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums ${
                  days === win
                    ? 'bg-brand-primary text-white'
                    : 'text-ink-muted hover:text-ink-strong'
                }`}
              >
                {win}d
              </Link>
            ))}
          </div>

          {isFull && (
            <a
              href={`/api/painel/metrics/export?janela=${days}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 text-xs font-semibold text-ink-strong hover:bg-subtle"
            >
              <Download className="h-3.5 w-3.5 text-brand-primary" />
              Exportar CSV
            </a>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="space-y-1 pt-5">
            <p className="text-xs font-medium text-ink-muted">Visualizações ({days}d)</p>
            <p className="font-serif text-3xl font-semibold text-ink-strong tabular-nums">
              {metrics.current.views}
            </p>
            <DeltaBadge val={metrics.deltas.viewsPct} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 pt-5">
            <p className="text-xs font-medium text-ink-muted">Cliques no WhatsApp</p>
            <p className="font-serif text-3xl font-semibold text-brand-primary tabular-nums">
              {metrics.current.whatsapp}
            </p>
            <DeltaBadge val={metrics.deltas.whatsappPct} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 pt-5">
            <p className="text-xs font-medium text-ink-muted">Ações totais &amp; Taxa conv.</p>
            <p className="font-serif text-3xl font-semibold text-ink-strong tabular-nums">
              {metrics.current.totalActions}{' '}
              <span className="text-base font-medium text-brand-primary">
                ({metrics.current.conversionRate}%)
              </span>
            </p>
            <DeltaBadge val={metrics.deltas.actionsPct} />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-1 pt-5">
            <p className="text-xs font-medium text-ink-muted">Agendamentos &amp; Leads</p>
            <p className="font-serif text-3xl font-semibold text-ink-strong tabular-nums">
              {metrics.current.bookingsCreated + metrics.current.leads}
            </p>
            <p className="text-[11px] text-ink-muted tabular-nums">
              {metrics.current.bookingsCreated} agenda · {metrics.current.leads} formulário
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico Diário SVG/CSS + Quebra por Canal */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-strong">
                <TrendingUp className="h-4 w-4 text-brand-primary" />
                Evolução Diária ({days} dias)
              </h2>
              <p className="text-xs text-ink-muted">Visualizações vs. Ações de conversão</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-brand-primary/30" />
                Views
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-xs bg-brand-primary" />
                Conversões
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div
              className="flex h-44 items-end gap-1 border-b border-hairline pb-2"
              role="img"
              aria-label="Gráfico diário de visualizações e conversões"
            >
              {metrics.dailySeries.map((day) => {
                const vPct = Math.round((day.views / maxDaily) * 100);
                const cPct = Math.round((day.conversions / maxDaily) * 100);
                return (
                  <div
                    key={day.date}
                    title={`${day.label}: ${day.views} views, ${day.conversions} conversões`}
                    className="flex h-full flex-1 items-end justify-center gap-0.5"
                  >
                    <div
                      className="w-full max-w-[10px] rounded-t-sm bg-brand-primary/30"
                      style={{ height: `${day.views > 0 ? Math.max(6, vPct) : 2}%` }}
                    />
                    <div
                      className="w-full max-w-[10px] rounded-t-sm bg-brand-primary"
                      style={{ height: `${day.conversions > 0 ? Math.max(6, cPct) : 0}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-ink-muted tabular-nums">
              <span>{metrics.dailySeries[0]?.label}</span>
              <span>{metrics.dailySeries[Math.floor(metrics.dailySeries.length / 2)]?.label}</span>
              <span>{metrics.dailySeries[metrics.dailySeries.length - 1]?.label}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="font-serif text-lg font-semibold text-ink-strong">
              Ações por Canal ({days}d)
            </h2>
          </CardHeader>
          <CardContent className="space-y-3">
            {channels.map((ch) => {
              const pct = Math.round((ch.value / maxChannel) * 100);
              return (
                <div key={ch.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-strong">{ch.label}</span>
                    <span className="font-semibold text-ink-strong tabular-nums">{ch.value}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className="h-full rounded-full bg-brand-primary"
                      style={{ width: `${ch.value > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Origens de Tráfego + Campanhas Destaque */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <h2 className="font-serif text-lg font-semibold text-ink-strong">
              Origens de Tráfego
            </h2>
          </CardHeader>
          <CardContent>
            {!isFull ? (
              <div className="space-y-3 rounded-2xl border border-brand-accent/35 bg-canvas p-4 text-xs">
                <p className="inline-flex items-center gap-1.5 font-semibold text-[#8A5B17]">
                  <Lock className="h-3.5 w-3.5" />
                  Detalhamento de origens liberado nos planos Profissional e Destaque
                </p>
                <p className="text-ink-muted">
                  Veja exatamente quantos visitantes vieram da Home, Busca, Categorias, Blog ou Google.
                </p>
                <Link
                  href="/painel/assinatura"
                  className="inline-block font-semibold text-brand-primary underline"
                >
                  Conhecer planos completos
                </Link>
              </div>
            ) : metrics.origins.length > 0 ? (
              <ul className="divide-y divide-hairline text-sm">
                {metrics.origins.map((orig) => (
                  <li key={orig.bucket} className="flex items-center justify-between py-2.5">
                    <span className="text-ink-strong">{orig.label}</span>
                    <span className="font-semibold text-ink-strong tabular-nums">
                      {orig.count}{' '}
                      <span className="text-xs font-normal text-ink-muted">({orig.pct}%)</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">
                Ainda sem visualizações suficientes para agrupar origens neste período.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-strong">
              <Megaphone className="h-4 w-4 text-brand-accent" />
              Campanhas Destaque ({days}d)
            </h2>
          </CardHeader>
          <CardContent>
            {metrics.campaigns.length > 0 ? (
              <div className="space-y-3">
                {metrics.campaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="flex items-center justify-between rounded-xl border border-hairline bg-canvas p-3 text-xs tabular-nums"
                  >
                    <div>
                      <Badge variant={camp.active ? 'success' : 'neutral'}>
                        {camp.placement}
                      </Badge>
                      <p className="mt-1 text-ink-muted">
                        {new Date(camp.startsAt).toLocaleDateString('pt-BR')} →{' '}
                        {new Date(camp.endsAt).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-ink-strong">
                        {camp.impressions} impr. · {camp.clicks} cliques
                      </p>
                      <p className="text-brand-primary font-semibold">CTR {camp.ctr}%</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-muted">
                Nenhuma campanha patrocinada ativa ou vinculada a este anúncio no período ({metrics.current.adImpressions} impressões / {metrics.current.adClicks} cliques).
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
