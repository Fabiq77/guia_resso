'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { DEFAULT_ENTITLEMENTS } from '@/lib/entitlements';
import { formatCurrencyBRL } from '@/lib/utils';
import type { MinisiteTemplate, Plan, PlanEntitlements } from '@/types/database';

const TEMPLATE_LABELS: { key: MinisiteTemplate; label: string }[] = [
  { key: 'spotlight_mosaic', label: 'Mosaico Destaque (Curvo)' },
  { key: 'editorial_authority', label: 'Editorial Autoridade' },
  { key: 'vitrine_showcase', label: 'Vitrine Comercial' },
];

type PlanRow = Plan & { listings_count: number };

function centsToReaisInput(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return '';
  return (cents / 100).toFixed(2);
}

function reaisInputToCents(val: string): number | null {
  const cleaned = val.trim().replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (Number.isNaN(num) || num < 0) return null;
  return Math.round(num * 100);
}

export function PlansManager({ plans }: { plans: PlanRow[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [monthly, setMonthly] = useState('39.90');
  const [quarterly, setQuarterly] = useState('');
  const [yearly, setYearly] = useState('');
  const [mpPreapprovalId, setMpPreapprovalId] = useState('');
  const [highlighted, setHighlighted] = useState(false);
  const [sortOrder, setSortOrder] = useState('1');
  const [active, setActive] = useState(true);
  const [entitlements, setEntitlements] = useState<PlanEntitlements>(DEFAULT_ENTITLEMENTS);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setSlug('');
    setDescription('');
    setMonthly('39.90');
    setQuarterly('');
    setYearly('');
    setMpPreapprovalId('');
    setHighlighted(false);
    setSortOrder(String(plans.length + 1));
    setActive(true);
    setEntitlements(DEFAULT_ENTITLEMENTS);
    setMessage(null);
  }

  function startEdit(plan: PlanRow) {
    setEditingId(plan.id);
    setName(plan.name);
    setSlug(plan.slug);
    setDescription(plan.description ?? '');
    setMonthly(centsToReaisInput(plan.price_monthly_cents));
    setQuarterly(centsToReaisInput(plan.price_quarterly_cents));
    setYearly(centsToReaisInput(plan.price_yearly_cents));
    setMpPreapprovalId(plan.mp_preapproval_plan_id ?? '');
    setHighlighted(plan.highlighted);
    setSortOrder(String(plan.sort_order));
    setActive(plan.active);
    setEntitlements({ ...DEFAULT_ENTITLEMENTS, ...plan.entitlements });
    setMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const monthlyCents = reaisInputToCents(monthly);
    if (monthlyCents === null) {
      setMessage('Informe um valor mensal válido.');
      return;
    }

    setBusy(true);
    setMessage(null);

    const payload = {
      name,
      slug: slug || undefined,
      description: description || null,
      price_monthly_cents: monthlyCents,
      price_quarterly_cents: reaisInputToCents(quarterly),
      price_yearly_cents: reaisInputToCents(yearly),
      mp_preapproval_plan_id: mpPreapprovalId || null,
      entitlements,
      highlighted,
      sort_order: Number(sortOrder) || 0,
      active,
    };

    try {
      const endpoint = editingId ? `/api/admin/plans/${editingId}` : '/api/admin/plans';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage(json.error ?? 'Erro ao salvar plano.');
        return;
      }
      resetForm();
      setMessage('Plano salvo com sucesso.');
      router.refresh();
    } catch {
      setMessage('Erro de conexão.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(plan: PlanRow) {
    if (!window.confirm(`Excluir o plano "${plan.name}"?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/plans/${plan.id}`, { method: 'DELETE' });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage(json.error ?? 'Não foi possível excluir.');
        return;
      }
      if (editingId === plan.id) resetForm();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-5">
        {plans.map((plan) => (
          <Card key={plan.id}>
            <CardContent className="flex items-start justify-between gap-3 pt-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={plan.active ? 'success' : 'neutral'}>
                    {plan.active ? 'Ativo' : 'Inativo'}
                  </Badge>
                  {plan.highlighted && <Badge variant="accent">Destacado</Badge>}
                  <span className="text-xs text-ink-muted tabular-nums">
                    {plan.listings_count} anúncios
                  </span>
                </div>
                <p className="font-serif text-lg font-semibold text-ink-strong">
                  {plan.name}{' '}
                  <span className="font-sans text-sm font-medium text-brand-primary tabular-nums">
                    {formatCurrencyBRL(plan.price_monthly_cents)}/mês
                  </span>
                </p>
                <p className="text-xs text-ink-muted">
                  Fotos: {plan.entitlements.max_photos} · Vídeos: {plan.entitlements.max_videos} ·
                  Cupons: {plan.entitlements.max_coupons} · Agenda:{' '}
                  {plan.entitlements.allow_booking ? 'Sim' : 'Não'} · Modelos:{' '}
                  {(plan.entitlements.allowed_templates ?? ['spotlight_mosaic']).length}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="outline" onClick={() => startEdit(plan)}>
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(plan)}
                  className="text-status-danger hover:bg-status-danger/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="lg:col-span-7">
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-ink-strong">
            {editingId ? 'Editar Plano' : 'Novo Plano'}
          </h2>
          {editingId && (
            <Button size="sm" variant="ghost" onClick={resetForm}>
              Cancelar edição
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Nome *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Slug</label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-gerado"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Descrição</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Mensal (R$) *
                </label>
                <input
                  required
                  value={monthly}
                  onChange={(e) => setMonthly(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Trimestral (R$)
                </label>
                <input
                  value={quarterly}
                  onChange={(e) => setQuarterly(e.target.value)}
                  placeholder="Opcional"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Anual (R$)</label>
                <input
                  value={yearly}
                  onChange={(e) => setYearly(e.target.value)}
                  placeholder="Opcional"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Mercado Pago Preapproval Plan ID
                </label>
                <input
                  value={mpPreapprovalId}
                  onChange={(e) => setMpPreapprovalId(e.target.value)}
                  placeholder="Opcional"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Ordem</label>
                <input
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-strong cursor-pointer">
                <input
                  type="checkbox"
                  checked={highlighted}
                  onChange={(e) => setHighlighted(e.target.checked)}
                  className="h-4 w-4 accent-brand-primary"
                />
                Plano em destaque na vitrine
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-strong cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 accent-brand-primary"
                />
                Plano ativo
              </label>
            </div>

            <div className="space-y-3 rounded-2xl border border-hairline bg-canvas p-4">
              <p className="text-xs font-semibold text-ink-strong">
                Permissões &amp; Limites (`entitlements` JSONB)
              </p>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Máx. fotos</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={entitlements.max_photos}
                    onChange={(e) =>
                      setEntitlements((p) => ({ ...p, max_photos: Number(e.target.value) || 1 }))
                    }
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Máx. vídeos</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={entitlements.max_videos}
                    onChange={(e) =>
                      setEntitlements((p) => ({ ...p, max_videos: Number(e.target.value) || 0 }))
                    }
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Máx. cupons</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={entitlements.max_coupons}
                    onChange={(e) =>
                      setEntitlements((p) => ({ ...p, max_coupons: Number(e.target.value) || 0 }))
                    }
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Search boost</label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={entitlements.search_boost}
                    onChange={(e) =>
                      setEntitlements((p) => ({ ...p, search_boost: Number(e.target.value) || 0 }))
                    }
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Selo curadoria</label>
                  <select
                    value={entitlements.verified_badge}
                    onChange={(e) =>
                      setEntitlements((p) => ({
                        ...p,
                        verified_badge: e.target.value as PlanEntitlements['verified_badge'],
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                  >
                    <option value="standard">standard</option>
                    <option value="verified">verified</option>
                    <option value="premium">premium</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">Nível Analytics</label>
                  <select
                    value={entitlements.analytics_level}
                    onChange={(e) =>
                      setEntitlements((p) => ({
                        ...p,
                        analytics_level: e.target.value as PlanEntitlements['analytics_level'],
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                  >
                    <option value="basic">basic</option>
                    <option value="full">full</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-ink-strong cursor-pointer">
                  <input
                    type="checkbox"
                    checked={entitlements.allow_video}
                    onChange={(e) =>
                      setEntitlements((p) => ({ ...p, allow_video: e.target.checked }))
                    }
                    className="accent-brand-primary"
                  />
                  Permite vídeos
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-ink-strong cursor-pointer">
                  <input
                    type="checkbox"
                    checked={entitlements.allow_coupons}
                    onChange={(e) =>
                      setEntitlements((p) => ({ ...p, allow_coupons: e.target.checked }))
                    }
                    className="accent-brand-primary"
                  />
                  Permite cupons
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-ink-strong cursor-pointer">
                  <input
                    type="checkbox"
                    checked={entitlements.allow_reviews}
                    onChange={(e) =>
                      setEntitlements((p) => ({ ...p, allow_reviews: e.target.checked }))
                    }
                    className="accent-brand-primary"
                  />
                  Resposta a reviews
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-ink-strong cursor-pointer">
                  <input
                    type="checkbox"
                    checked={entitlements.allow_ads}
                    onChange={(e) =>
                      setEntitlements((p) => ({ ...p, allow_ads: e.target.checked }))
                    }
                    className="accent-brand-primary"
                  />
                  Elegível a Ads
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-brand-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(entitlements.allow_booking)}
                    onChange={(e) =>
                      setEntitlements((p) => ({ ...p, allow_booking: e.target.checked }))
                    }
                    className="accent-brand-primary"
                  />
                  Permite Agendamento Online
                </label>
              </div>

              <div className="border-t border-hairline pt-3">
                <p className="mb-2 text-[11px] font-semibold text-ink-muted">
                  Modelos de Mini-Site liberados
                </p>
                <div className="flex flex-wrap gap-3">
                  {TEMPLATE_LABELS.map((tpl) => {
                    const current = entitlements.allowed_templates ?? ['spotlight_mosaic'];
                    const checked = current.includes(tpl.key);
                    return (
                      <label
                        key={tpl.key}
                        className="inline-flex items-center gap-1.5 text-xs text-ink-strong cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? Array.from(new Set([...current, tpl.key]))
                              : current.filter((k) => k !== tpl.key);
                            setEntitlements((p) => ({
                              ...p,
                              allowed_templates: next.length > 0 ? next : ['spotlight_mosaic'],
                            }));
                          }}
                          className="accent-brand-primary"
                        />
                        {tpl.label}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {message && <p className="text-xs font-medium text-brand-primary">{message}</p>}

            <Button type="submit" disabled={busy}>
              {busy ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Criar plano'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
