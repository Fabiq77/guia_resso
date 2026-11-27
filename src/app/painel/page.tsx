import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { calculateListingQualityScore } from '@/lib/entitlements';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';
import type { ListingStatus } from '@/types/database';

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

      {/* KPIs 30 dias */}
      <div className="grid gap-4 sm:grid-cols-3">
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
            <p className="text-xs font-medium text-ink-muted">Cliques no WhatsApp (30 dias)</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-brand-primary tabular-nums">
              {analyticsSummary.whatsapp30d}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium text-ink-muted">Cliques em Redes / Site (30 dias)</p>
            <p className="mt-1 font-serif text-3xl font-semibold text-ink-strong tabular-nums">
              {analyticsSummary.social30d}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Onboarding + Checklist de Qualidade */}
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
          <CardContent className="space-y-3">
            {quality.items.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-3 text-sm">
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
                <span className="text-xs font-medium text-ink-muted tabular-nums">
                  +{item.weight}%
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink-strong">
              <Sparkles className="h-5 w-5 text-brand-accent" />
              Como funciona aqui
            </h2>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-ink-muted">
            <p>
              <strong className="text-ink-strong">1. Preencha com foco na dor do cliente:</strong>{' '}
              descreva claramente o que você resolve, áreas de atuação e cidade/atendimento online.
            </p>
            <p>
              <strong className="text-ink-strong">2. Envie para curadoria:</strong> avaliamos
              manualmente antes de gerar cobrança.
            </p>
            <p>
              <strong className="text-ink-strong">3. Publique e acompanhe o retorno:</strong> após
              aprovação e pagamento no Mercado Pago, acompanhe views, cliques no WhatsApp e reviews
              verificados.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
