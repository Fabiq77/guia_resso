import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Circle,
  ExternalLink,
  Inbox,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { calculateListingQualityScore } from '@/lib/entitlements';
import { getAdvertiserMetrics } from '@/lib/painel/metrics';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Booking, ListingStatus } from '@/types/database';

export const dynamic = 'force-dynamic';

const STATUS_META: Record<
  ListingStatus,
  { label: string; variant: 'neutral' | 'primary' | 'accent' | 'success' | 'warning'; desc: string }
> = {
  draft: {
    label: 'Rascunho',
    variant: 'neutral',
    desc: 'Complete seu perfil e clique em "Enviar para Curadoria" quando estiver pronto.',
  },
  pending_review: {
    label: 'Em Curadoria',
    variant: 'warning',
    desc: 'Seu anúncio está na fila de análise. Nenhuma cobrança ocorre antes da aprovação.',
  },
  changes_requested: {
    label: 'Ajustes Solicitados',
    variant: 'warning',
    desc: 'Revise as observações da curadoria em Meu Anúncio e reenvie para aprovação.',
  },
  approved_awaiting_payment: {
    label: 'Aprovado · Aguardando Pagamento',
    variant: 'accent',
    desc: 'Sua curadoria foi aprovada! Escolha um plano em Plano & Pagamento para publicar.',
  },
  published: {
    label: 'Publicado no Guia',
    variant: 'success',
    desc: 'Seu mini-site está ativo, indexável pelo Google e pronto para receber contatos.',
  },
  paused: {
    label: 'Pausado',
    variant: 'neutral',
    desc: 'Anúncio temporariamente oculto das buscas públicas.',
  },
  expired: {
    label: 'Expirado',
    variant: 'warning',
    desc: 'Período encerrado. Renove em Plano & Pagamento para voltar a aparecer nas buscas.',
  },
  rejected: {
    label: 'Não aprovado',
    variant: 'warning',
    desc: 'Consulte os motivos informados pela curadoria antes de reenviar.',
  },
};

export default async function PainelHomePage() {
  const { profile } = await getAuthenticatedProfile();
  const { listing, activePlan, entitlements, analyticsSummary } =
    await getAdvertiserWorkspace(profile.id);

  const quality = calculateListingQualityScore(listing ?? {});
  const statusInfo = listing ? STATUS_META[listing.status] : null;

  let upcomingBookings: Booking[] = [];
  let recentLeads: { id: string; name: string; created_at: string; status: string }[] = [];
  let sparkline: { date: string; label: string; views: number; conversions: number }[] = [];

  if (listing) {
    const admin = createAdminClient();
    const nowIso = new Date().toISOString();
    const [{ data: bks }, { data: leads }, metrics14] = await Promise.all([
      admin
        .from('bookings')
        .select('*')
        .eq('listing_id', listing.id)
        .in('status', ['pending', 'confirmed'])
        .gte('starts_at', nowIso)
        .order('starts_at', { ascending: true })
        .limit(4),
      admin
        .from('contact_submissions')
        .select('id, name, created_at, status')
        .eq('listing_id', listing.id)
        .eq('form_type', 'listing_inquiry')
        .order('created_at', { ascending: false })
        .limit(4),
      getAdvertiserMetrics(listing.id, 30),
    ]);
    upcomingBookings = (bks ?? []) as Booking[];
    recentLeads = (leads ?? []) as typeof recentLeads;
    sparkline = metrics14.dailySeries.slice(-14);
  }

  const maxSpark = Math.max(1, ...sparkline.map((s) => s.views));

  return (
    <div className="space-y-6">
      {/* Status Banner */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 pt-6 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={statusInfo?.variant ?? 'neutral'}>
                {statusInfo?.label ?? 'Sem anúncio criado'}
              </Badge>
              {activePlan && (
                <Badge variant="primary">
                  Plano {activePlan.name} · até {entitlements.max_photos} fotos
                </Badge>
              )}
              {listing?.is_courtesy && <Badge variant="accent">Cortesia Ativa</Badge>}
            </div>
            <h1 className="font-serif text-2xl font-semibold text-ink-strong">
              {listing ? listing.title : `Bem-vindo(a), ${profile.full_name}`}
            </h1>
            <p className="text-sm text-ink-muted">
              {statusInfo?.desc ??
                'Comece criando seu anúncio profissional. A curadoria acontece antes de qualquer cobrança.'}
            </p>
            {listing?.review_notes && (
              <p className="mt-2 flex items-start gap-2 rounded-xl border border-status-warning/30 bg-status-warning/5 p-3 text-xs text-ink-strong">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
                <span>
                  <strong>Nota da curadoria:</strong> {listing.review_notes}
                </span>
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {listing?.status === 'approved_awaiting_payment' && (
              <Link
                href="/painel/assinatura"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white"
              >
                Ativar Plano <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            {listing?.status === 'published' && (
              <Link
                href={`/profissional/${listing.slug}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-4 text-sm font-medium text-ink-strong hover:bg-subtle"
              >
                Ver Mini-site <ExternalLink className="h-4 w-4" />
              </Link>
            )}
            <Link
              href="/painel/anuncio"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white hover:bg-brand-primary-hover"
            >
              {listing ? 'Editar Anúncio' : 'Criar Meu Anúncio'}
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* KPIs 30 dias + Mini Sparkline 14 dias */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-ink-muted">Visualizações (30 dias)</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-ink-strong tabular-nums">
              {analyticsSummary.views30d}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-ink-muted">Cliques no WhatsApp (30d)</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-brand-primary tabular-nums">
              {analyticsSummary.whatsapp30d}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-ink-muted">Redes / Site / Tel (30d)</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-ink-strong tabular-nums">
              {analyticsSummary.social30d}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-ink-muted">Ritmo 14 dias</p>
              <Link href="/painel/metricas" className="text-[11px] font-semibold text-brand-primary hover:underline">
                Ver tudo
              </Link>
            </div>
            <div className="mt-2 flex h-10 items-end gap-1">
              {sparkline.length > 0 ? (
                sparkline.map((s) => (
                  <div
                    key={s.date}
                    title={`${s.label}: ${s.views} views`}
                    className="flex-1 rounded-t-xs bg-brand-primary/70"
                    style={{ height: `${s.views > 0 ? Math.max(14, Math.round((s.views / maxSpark) * 100)) : 8}%` }}
                  />
                ))
              ) : (
                <p className="text-xs text-ink-muted">Sem dados ainda</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Checklist Clicável + Como Funciona */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-ink-strong">
                Checklist de Qualidade do Anúncio
              </h2>
              <span className="font-serif text-xl font-semibold text-brand-primary tabular-nums">
                {quality.score}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-brand-primary transition-all duration-300"
                style={{ width: `${quality.score}%` }}
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {quality.items.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-sm transition-colors hover:bg-canvas"
              >
                <span className="flex items-center gap-2.5 text-ink-strong">
                  {item.passed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-ink-muted/50" />
                  )}
                  <span className={item.passed ? 'text-ink-muted' : 'font-medium'}>
                    {item.label}
                  </span>
                </span>
                <span className="text-xs font-medium text-brand-primary tabular-nums">
                  {item.passed ? `+${item.weight}%` : `Completar (+${item.weight}%)`}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink-strong">
              <Sparkles className="h-5 w-5 text-brand-accent" />
              Próximos Passos
            </h2>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-ink-muted">
            <p>
              <strong className="text-ink-strong">1. Complete as 4 etapas:</strong> inclua fotos,
              horários, modelo de mini-site e os dados de verificação na curadoria.
            </p>
            <p>
              <strong className="text-ink-strong">2. Ative seu agendamento:</strong> se o seu plano
              permitir, configure sua disponibilidade semanal em{' '}
              <Link href="/painel/agendamento" className="text-brand-primary underline">
                Agendamento
              </Link>
              .
            </p>
            <p>
              <strong className="text-ink-strong">3. Acompanhe o retorno:</strong> veja leads em{' '}
              <Link href="/painel/mensagens" className="text-brand-primary underline">
                Mensagens
              </Link>{' '}
              e canais detalhados em{' '}
              <Link href="/painel/metricas" className="text-brand-primary underline">
                Métricas
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Próximos Agendamentos + Últimos Leads */}
      {listing && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-strong">
                <CalendarCheck2 className="h-4 w-4 text-brand-primary" />
                Próximos Agendamentos
              </h2>
              <Link
                href="/painel/agendamento"
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                Abrir agenda
              </Link>
            </CardHeader>
            <CardContent>
              {upcomingBookings.length > 0 ? (
                <ul className="divide-y divide-hairline text-sm">
                  {upcomingBookings.map((b) => (
                    <li key={b.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-medium text-ink-strong">{b.client_name}</p>
                        <p className="text-xs text-ink-muted">{b.service_name}</p>
                      </div>
                      <span className="text-xs font-semibold text-brand-primary tabular-nums">
                        {new Date(b.starts_at).toLocaleString('pt-BR', {
                          timeZone: 'America/Sao_Paulo',
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-muted">Nenhum agendamento futuro no momento.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-strong">
                <Inbox className="h-4 w-4 text-brand-primary" />
                Últimos Leads Recebidos
              </h2>
              <Link
                href="/painel/mensagens"
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                Ver mensagens
              </Link>
            </CardHeader>
            <CardContent>
              {recentLeads.length > 0 ? (
                <ul className="divide-y divide-hairline text-sm">
                  {recentLeads.map((ld) => (
                    <li key={ld.id} className="flex items-center justify-between py-2.5">
                      <span className="font-medium text-ink-strong">{ld.name}</span>
                      <span className="text-xs text-ink-muted tabular-nums">
                        {new Date(ld.created_at).toLocaleDateString('pt-BR')}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-muted">Nenhuma mensagem recebida ainda.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
