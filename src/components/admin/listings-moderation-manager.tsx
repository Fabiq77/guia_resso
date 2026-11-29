'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Gift,
  Pause,
  Play,
  Search,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { AdminListingItem } from '@/lib/admin/queries';
import type { Category, ListingStatus, MinisiteTemplate, Plan, PlanEntitlements } from '@/types/database';

const STATUS_LABELS: Record<
  ListingStatus,
  { label: string; variant: 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger' }
> = {
  draft: { label: 'Rascunho', variant: 'neutral' },
  pending_review: { label: 'Na fila', variant: 'warning' },
  changes_requested: { label: 'Ajustes', variant: 'warning' },
  approved_awaiting_payment: { label: 'Aguardando pgto', variant: 'primary' },
  published: { label: 'Publicado', variant: 'success' },
  paused: { label: 'Pausado', variant: 'neutral' },
  expired: { label: 'Expirado', variant: 'danger' },
  rejected: { label: 'Recusado', variant: 'danger' },
};

const FILTER_TABS: { key: 'all' | ListingStatus; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'pending_review', label: 'Na fila' },
  { key: 'approved_awaiting_payment', label: 'Aguardando pgto' },
  { key: 'changes_requested', label: 'Ajustes' },
  { key: 'published', label: 'Publicados' },
  { key: 'paused', label: 'Pausados' },
  { key: 'expired', label: 'Expirados' },
  { key: 'rejected', label: 'Recusados' },
  { key: 'draft', label: 'Rascunhos' },
];

const TEMPLATE_OPTIONS: { key: MinisiteTemplate; label: string }[] = [
  { key: 'spotlight_mosaic', label: 'Mosaico Curvo' },
  { key: 'editorial_authority', label: 'Editorial Autoridade' },
  { key: 'vitrine_showcase', label: 'Vitrine Comercial' },
];

function ListingAdminRow({
  item,
  plans,
}: {
  item: AdminListingItem;
  plans: Plan[];
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(item.status === 'pending_review');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [reviewNotes, setReviewNotes] = useState(item.review_notes ?? '');
  const [planId, setPlanId] = useState(item.plan_id ?? '');
  const [featured, setFeatured] = useState(item.featured);
  const [isCourtesy, setIsCourtesy] = useState(item.is_courtesy);
  const [courtesyUntil, setCourtesyUntil] = useState(
    item.courtesy_until ? item.courtesy_until.slice(0, 10) : ''
  );

  const initialOverrides = (item.entitlement_overrides ?? {}) as Partial<PlanEntitlements>;
  const [maxPhotos, setMaxPhotos] = useState(
    initialOverrides.max_photos !== undefined ? String(initialOverrides.max_photos) : ''
  );
  const [searchBoost, setSearchBoost] = useState(
    initialOverrides.search_boost !== undefined ? String(initialOverrides.search_boost) : ''
  );
  const [verifiedBadge, setVerifiedBadge] = useState(initialOverrides.verified_badge ?? '');
  const [allowVideo, setAllowVideo] = useState<string>(
    initialOverrides.allow_video === undefined ? '' : String(initialOverrides.allow_video)
  );
  const [allowCoupons, setAllowCoupons] = useState<string>(
    initialOverrides.allow_coupons === undefined ? '' : String(initialOverrides.allow_coupons)
  );
  const [allowReviews, setAllowReviews] = useState<string>(
    initialOverrides.allow_reviews === undefined ? '' : String(initialOverrides.allow_reviews)
  );
  const [allowAds, setAllowAds] = useState<string>(
    initialOverrides.allow_ads === undefined ? '' : String(initialOverrides.allow_ads)
  );
  const [allowBooking, setAllowBooking] = useState<string>(
    initialOverrides.allow_booking === undefined ? '' : String(initialOverrides.allow_booking)
  );
  const [allowedTemplates, setAllowedTemplates] = useState<MinisiteTemplate[]>(
    initialOverrides.allowed_templates ?? []
  );

  const badge = STATUS_LABELS[item.status] ?? STATUS_LABELS.draft;

  const fieldLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const def of item.category?.field_schema ?? []) {
      map.set(def.key, def.label);
    }
    return map;
  }, [item.category?.field_schema]);

  async function callListingAction(action: string, extra?: Record<string, unknown>) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/listings/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          review_notes: reviewNotes.trim() || null,
          plan_id: planId || null,
          featured,
          courtesy_until: courtesyUntil || null,
          ...extra,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setFeedback(json.error ?? 'Erro ao atualizar anúncio.');
        return;
      }
      setFeedback('Atualizado com sucesso.');
      router.refresh();
    } catch {
      setFeedback('Erro de conexão.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveConfig() {
    const overrides: Partial<PlanEntitlements> = {};
    if (maxPhotos.trim()) overrides.max_photos = Number(maxPhotos);
    if (searchBoost.trim()) overrides.search_boost = Number(searchBoost);
    if (verifiedBadge) {
      overrides.verified_badge = verifiedBadge as PlanEntitlements['verified_badge'];
    }
    if (allowVideo !== '') overrides.allow_video = allowVideo === 'true';
    if (allowCoupons !== '') overrides.allow_coupons = allowCoupons === 'true';
    if (allowReviews !== '') overrides.allow_reviews = allowReviews === 'true';
    if (allowAds !== '') overrides.allow_ads = allowAds === 'true';
    if (allowBooking !== '') overrides.allow_booking = allowBooking === 'true';
    if (allowedTemplates.length > 0) overrides.allowed_templates = allowedTemplates;

    await callListingAction('update_config', {
      is_courtesy: isCourtesy,
      entitlement_overrides: overrides,
    });
  }

  async function handleDelete() {
    if (!window.confirm(`Excluir permanentemente o anúncio "${item.title}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/listings/${item.id}`, { method: 'DELETE' });
      if (res.ok) router.refresh();
      else setFeedback('Não foi possível excluir.');
    } finally {
      setBusy(false);
    }
  }

  const photos = [item.cover_image_url, ...(item.gallery_urls ?? [])].filter(
    (u): u is string => Boolean(u)
  );

  return (
    <Card>
      <CardContent className="space-y-4 pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={badge.variant}>{badge.label}</Badge>
              {item.is_courtesy && <Badge variant="accent">Cortesia</Badge>}
              {item.featured && <Badge variant="primary">Destaque</Badge>}
              <span className="text-xs text-ink-muted tabular-nums">
                Qualidade: <strong className="text-ink-strong">{item.quality_score}%</strong>
              </span>
            </div>

            <h3 className="font-serif text-lg font-semibold text-ink-strong">{item.title}</h3>
            <p className="text-xs text-ink-muted">
              Responsável:{' '}
              <strong className="text-ink-strong">{item.profile?.full_name ?? '—'}</strong>
              {' · '}
              Categoria: {item.category?.name ?? 'Sem categoria'}
              {' · '}
              Plano: {item.plan?.name ?? 'Não selecionado'}
              {item.city ? ` · ${item.city}/${item.state ?? ''}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/anuncios/${item.id}/preview`}
              target="_blank"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-hairline bg-canvas px-3 text-xs font-medium text-ink-strong hover:bg-subtle"
            >
              <Eye className="h-3.5 w-3.5 text-brand-primary" />
              Preview
            </Link>
            {item.status === 'published' && (
              <Link
                href={`/profissional/${item.slug}`}
                target="_blank"
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-hairline bg-canvas px-3 text-xs font-medium text-ink-strong hover:bg-subtle"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Mini-site
              </Link>
            )}
            <Button variant="outline" size="sm" onClick={() => setExpanded((v) => !v)}>
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {expanded ? 'Recolher' : 'Moderar'}
            </Button>
          </div>
        </div>

        {expanded && (
          <div className="space-y-4 border-t border-hairline pt-4">
            {/* Dossiê Completo de Curadoria */}
            <div className="grid gap-4 rounded-2xl border border-hairline bg-canvas p-4 text-xs lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-7">
                <p className="font-semibold text-ink-strong">Dossiê do Anúncio</p>
                {item.short_description && (
                  <p className="text-ink-muted">
                    <strong className="text-ink-strong">Resumo:</strong> {item.short_description}
                  </p>
                )}
                {item.description && (
                  <p className="line-clamp-4 whitespace-pre-line text-ink-muted">
                    <strong className="text-ink-strong">Descrição:</strong> {item.description}
                  </p>
                )}
                <p className="text-ink-muted">
                  <strong className="text-ink-strong">Contatos:</strong> WhatsApp:{' '}
                  {item.whatsapp || '—'} · Tel: {item.phone || '—'} · E-mail:{' '}
                  {item.public_email || '—'}
                </p>
                <p className="text-ink-muted">
                  <strong className="text-ink-strong">Modelo escolhido:</strong>{' '}
                  <code>{item.minisite_template}</code> ·{' '}
                  <strong className="text-ink-strong">Termos aceitos:</strong>{' '}
                  {item.terms_accepted_at
                    ? new Date(item.terms_accepted_at).toLocaleString('pt-BR')
                    : 'Não registrado'}
                </p>
                {Object.keys(item.segment_fields ?? {}).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {Object.entries(item.segment_fields).map(([k, v]) => (
                      <span
                        key={k}
                        className="rounded-lg border border-hairline bg-surface px-2 py-1 text-[11px]"
                      >
                        <strong>{fieldLabelMap.get(k) ?? k}:</strong>{' '}
                        {typeof v === 'boolean' ? (v ? 'Sim' : 'Não') : String(v)}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 lg:col-span-5">
                <p className="font-semibold text-ink-strong">
                  Verificação Privada (LGPD) &amp; Fotos ({photos.length})
                </p>
                {item.verification ? (
                  <div className="rounded-xl border border-hairline bg-surface p-2.5 space-y-1">
                    <p>
                      <strong>Documento:</strong>{' '}
                      {item.verification.document_type?.toUpperCase() || '—'}{' '}
                      {item.verification.document_number || 'não informado'}
                    </p>
                    <p>
                      <strong>Registro:</strong> {item.verification.registry_code || '—'}
                    </p>
                    {item.verification.reviewer_message && (
                      <p className="text-ink-muted">
                        <strong>Msg p/ curadoria:</strong> {item.verification.reviewer_message}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-ink-muted">Sem dados de verificação preenchidos.</p>
                )}

                {photos.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {photos.slice(0, 6).map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative h-12 w-16 overflow-hidden rounded-lg border border-hairline bg-subtle"
                      >
                        <Image src={url} alt={`Foto ${idx + 1}`} fill sizes="64px" className="object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Plano</label>
                <select
                  value={planId}
                  onChange={(e) => setPlanId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm text-ink-strong"
                >
                  <option value="">Sem plano</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Cortesia válida até (opcional)
                </label>
                <input
                  type="date"
                  value={courtesyUntil}
                  onChange={(e) => setCourtesyUntil(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm text-ink-strong"
                />
              </div>

              <div className="flex flex-col justify-end gap-2 pb-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-strong cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-brand-primary"
                  />
                  Destaque prioritário nas listagens
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-strong cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCourtesy}
                    onChange={(e) => setIsCourtesy(e.target.checked)}
                    className="h-4 w-4 accent-brand-primary"
                  />
                  Marcar como Cortesia
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Notas da curadoria (enviadas por e-mail ao pedir ajustes ou recusar)
              </label>
              <textarea
                rows={2}
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Ex.: Inclua foto de capa nítida e informe sua cidade ou atendimento online."
                className="w-full rounded-xl border border-hairline bg-surface p-3 text-sm text-ink-strong"
              />
            </div>

            {/* Entitlement Overrides */}
            <details className="rounded-xl border border-hairline bg-canvas p-3">
              <summary className="cursor-pointer text-xs font-semibold text-brand-primary">
                Overrides manuais de Entitlements (JSONB)
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Máx. fotos</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={maxPhotos}
                    onChange={(e) => setMaxPhotos(e.target.value)}
                    placeholder="Padrão do plano"
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Search boost</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={searchBoost}
                    onChange={(e) => setSearchBoost(e.target.value)}
                    placeholder="Ex.: 30"
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Selo</label>
                  <select
                    value={verifiedBadge}
                    onChange={(e) => setVerifiedBadge(e.target.value)}
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                  >
                    <option value="">Padrão do plano</option>
                    <option value="standard">standard</option>
                    <option value="verified">verified</option>
                    <option value="premium">premium</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Agendamento</label>
                  <select
                    value={allowBooking}
                    onChange={(e) => setAllowBooking(e.target.value)}
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                  >
                    <option value="">Padrão do plano</option>
                    <option value="true">Permitido</option>
                    <option value="false">Bloqueado</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Vídeos</label>
                  <select
                    value={allowVideo}
                    onChange={(e) => setAllowVideo(e.target.value)}
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                  >
                    <option value="">Padrão</option>
                    <option value="true">Permitido</option>
                    <option value="false">Bloqueado</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Cupons</label>
                  <select
                    value={allowCoupons}
                    onChange={(e) => setAllowCoupons(e.target.value)}
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                  >
                    <option value="">Padrão</option>
                    <option value="true">Permitido</option>
                    <option value="false">Bloqueado</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Reviews</label>
                  <select
                    value={allowReviews}
                    onChange={(e) => setAllowReviews(e.target.value)}
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                  >
                    <option value="">Padrão</option>
                    <option value="true">Permitido</option>
                    <option value="false">Bloqueado</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Elegível Ads</label>
                  <select
                    value={allowAds}
                    onChange={(e) => setAllowAds(e.target.value)}
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                  >
                    <option value="">Padrão</option>
                    <option value="true">Sim</option>
                    <option value="false">Não</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 border-t border-hairline pt-2.5">
                <p className="mb-1.5 text-[11px] text-ink-muted">
                  Override de modelos de mini-site (deixe desmarcado para seguir o plano):
                </p>
                <div className="flex flex-wrap gap-3">
                  {TEMPLATE_OPTIONS.map((tpl) => {
                    const checked = allowedTemplates.includes(tpl.key);
                    return (
                      <label
                        key={tpl.key}
                        className="inline-flex items-center gap-1.5 text-xs text-ink-strong cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setAllowedTemplates((prev) =>
                              e.target.checked
                                ? Array.from(new Set([...prev, tpl.key]))
                                : prev.filter((k) => k !== tpl.key)
                            )
                          }
                          className="accent-brand-primary"
                        />
                        {tpl.label}
                      </label>
                    );
                  })}
                </div>
              </div>
            </details>

            {feedback && <p className="text-xs font-medium text-brand-primary">{feedback}</p>}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                disabled={busy}
                onClick={() => callListingAction('approve_payment')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Aprovar p/ Pagamento
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => callListingAction('publish_courtesy')}
              >
                <Gift className="h-3.5 w-3.5" />
                Publicar Cortesia
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => callListingAction('request_changes')}
              >
                Pedir Ajustes
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => callListingAction('reject')}
              >
                <XCircle className="h-3.5 w-3.5 text-status-danger" />
                Recusar
              </Button>
              {item.status === 'published' ? (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => callListingAction('pause')}
                >
                  <Pause className="h-3.5 w-3.5" />
                  Pausar
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => callListingAction('reactivate')}
                >
                  <Play className="h-3.5 w-3.5" />
                  Publicar / Reativar
                </Button>
              )}
              <Button size="sm" variant="outline" disabled={busy} onClick={handleSaveConfig}>
                Salvar Plano &amp; Overrides
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={handleDelete}
                className="ml-auto text-status-danger hover:bg-status-danger/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Excluir
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ListingsModerationManager({
  listings,
  categories,
  plans,
}: {
  listings: AdminListingItem[];
  categories: Category[];
  plans: Plan[];
}) {
  const hasPending = listings.some((l) => l.status === 'pending_review');
  const [statusFilter, setStatusFilter] = useState<'all' | ListingStatus>(
    hasPending ? 'pending_review' : 'all'
  );
  const [categoryFilter, setCategoryFilter] = useState('');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter && item.category_id !== categoryFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.profile?.full_name ?? ''} ${item.city ?? ''} ${item.profession ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, statusFilter, categoryFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {FILTER_TABS.map((tab) => {
          const count =
            tab.key === 'all'
              ? listings.length
              : listings.filter((l) => l.status === tab.key).length;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                statusFilter === tab.key
                  ? 'border-brand-primary bg-brand-primary text-white'
                  : 'border-hairline bg-surface text-ink-muted hover:text-ink-strong'
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-12">
        <div className="relative sm:col-span-7">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, profissional, cidade..."
            className="h-10 w-full rounded-xl border border-hairline bg-surface pl-9 pr-3 text-sm text-ink-strong"
          />
        </div>
        <div className="sm:col-span-5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm text-ink-strong"
          >
            <option value="">Todas as categorias</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((item) => (
            <ListingAdminRow key={item.id} item={item} plans={plans} />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-sm text-ink-muted">
            Nenhum anúncio encontrado com os filtros atuais.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
