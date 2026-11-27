'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Edit3, Pause, Play, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { AdminCampaignItem, AdminListingOption } from '@/lib/admin/queries';
import type { CampaignPlacement } from '@/types/database';

const PLACEMENT_LABELS: Record<CampaignPlacement, string> = {
  home_top: 'Home (Topo)',
  category_banner: 'Banner da Categoria',
  search_top: 'Topo da Busca (/ache-aqui)',
};

function defaultDateInputs() {
  const start = new Date();
  const end = new Date(Date.now() + 30 * 86400_000);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

function getCampaignLiveState(c: AdminCampaignItem) {
  if (!c.active) return { label: 'Pausada', variant: 'neutral' as const };
  const now = Date.now();
  const s = new Date(c.starts_at).getTime();
  const e = new Date(c.ends_at).getTime();
  if (now < s) return { label: 'Agendada', variant: 'warning' as const };
  if (now > e) return { label: 'Encerrada', variant: 'danger' as const };
  return { label: 'Ativa agora', variant: 'success' as const };
}

export function CampaignsManager({
  campaigns,
  publishedListings,
}: {
  campaigns: AdminCampaignItem[];
  publishedListings: AdminListingOption[];
}) {
  const router = useRouter();
  const defaults = defaultDateInputs();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [listingId, setListingId] = useState(publishedListings[0]?.id ?? '');
  const [placement, setPlacement] = useState<CampaignPlacement>('home_top');
  const [priority, setPriority] = useState('20');
  const [startsAt, setStartsAt] = useState(defaults.start);
  const [endsAt, setEndsAt] = useState(defaults.end);
  const [active, setActive] = useState(true);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function resetForm() {
    const d = defaultDateInputs();
    setEditingId(null);
    setListingId(publishedListings[0]?.id ?? '');
    setPlacement('home_top');
    setPriority('20');
    setStartsAt(d.start);
    setEndsAt(d.end);
    setActive(true);
    setMessage(null);
  }

  function startEdit(c: AdminCampaignItem) {
    setEditingId(c.id);
    setListingId(c.listing_id);
    setPlacement(c.placement);
    setPriority(String(c.priority));
    setStartsAt(c.starts_at.slice(0, 10));
    setEndsAt(c.ends_at.slice(0, 10));
    setActive(c.active);
    setMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const endpoint = editingId
        ? `/api/admin/campaigns/${editingId}`
        : '/api/admin/campaigns';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listing_id: listingId,
          placement,
          priority: Number(priority) || 10,
          starts_at: `${startsAt}T00:00:00.000Z`,
          ends_at: `${endsAt}T23:59:59.000Z`,
          active,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage(json.error ?? 'Erro ao salvar campanha.');
        return;
      }
      resetForm();
      setMessage('Campanha salva com sucesso.');
      router.refresh();
    } catch {
      setMessage('Erro de conexão.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(c: AdminCampaignItem) {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${c.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !c.active }),
      });
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(c: AdminCampaignItem) {
    if (!window.confirm('Excluir esta campanha?')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/campaigns/${c.id}`, { method: 'DELETE' });
      if (res.ok) {
        if (editingId === c.id) resetForm();
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-ink-strong">
            {editingId ? 'Editar Campanha' : 'Nova Campanha Patrocinada'}
          </h2>
          {editingId && (
            <Button size="sm" variant="ghost" onClick={resetForm}>
              Cancelar edição
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Anúncio publicado *
                </label>
                <select
                  required
                  value={listingId}
                  onChange={(e) => setListingId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                >
                  {publishedListings.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title} {l.category_name ? `(${l.category_name})` : ''}{' '}
                      {l.allow_ads ? '★ Elegível Ads' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-medium text-ink-muted">Slot *</label>
                <select
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value as CampaignPlacement)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                >
                  <option value="home_top">Home (Topo)</option>
                  <option value="category_banner">Banner da Categoria</option>
                  <option value="search_top">Topo da Busca (/ache-aqui)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-ink-muted">Prioridade</label>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Início *</label>
                <input
                  type="date"
                  required
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Término *</label>
                <input
                  type="date"
                  required
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-strong cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="h-4 w-4 accent-brand-primary"
                  />
                  Campanha ativa
                </label>
              </div>
            </div>

            {message && <p className="text-xs font-medium text-brand-primary">{message}</p>}

            <Button type="submit" disabled={busy || publishedListings.length === 0}>
              {busy ? 'Salvando...' : editingId ? 'Salvar campanha' : 'Criar campanha'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-serif text-lg font-semibold text-ink-strong">
            Campanhas Cadastradas &amp; Performance Real
          </h2>
        </CardHeader>
        <CardContent>
          {campaigns.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline text-xs text-ink-muted">
                    <th className="pb-2 font-medium">Anúncio</th>
                    <th className="pb-2 font-medium">Slot</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium">Janela</th>
                    <th className="pb-2 text-right font-medium">Impressões</th>
                    <th className="pb-2 text-right font-medium">Cliques</th>
                    <th className="pb-2 text-right font-medium">CTR</th>
                    <th className="pb-2 text-right font-medium">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline tabular-nums">
                  {campaigns.map((c) => {
                    const st = getCampaignLiveState(c);
                    return (
                      <tr key={c.id}>
                        <td className="py-3 pr-3">
                          {c.listing ? (
                            <Link
                              href={`/profissional/${c.listing.slug}`}
                              target="_blank"
                              className="font-medium text-ink-strong hover:text-brand-primary"
                            >
                              {c.listing.title}
                            </Link>
                          ) : (
                            <span className="text-ink-muted">Anúncio removido</span>
                          )}
                          <p className="text-xs text-ink-muted">
                            {c.listing?.category_name ?? '—'} · Prio {c.priority}
                          </p>
                        </td>
                        <td className="py-3 pr-3 text-xs text-ink-strong">
                          {PLACEMENT_LABELS[c.placement]}
                        </td>
                        <td className="py-3 pr-3">
                          <Badge variant={st.variant}>{st.label}</Badge>
                        </td>
                        <td className="py-3 pr-3 text-xs text-ink-muted">
                          {new Date(c.starts_at).toLocaleDateString('pt-BR')} →{' '}
                          {new Date(c.ends_at).toLocaleDateString('pt-BR')}
                        </td>
                        <td className="py-3 text-right font-medium text-ink-strong">
                          {c.impressions}
                        </td>
                        <td className="py-3 text-right font-semibold text-brand-primary">
                          {c.clicks}
                        </td>
                        <td className="py-3 text-right text-ink-strong">{c.ctr}%</td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => toggleActive(c)}
                              title={c.active ? 'Pausar' : 'Ativar'}
                            >
                              {c.active ? (
                                <Pause className="h-3.5 w-3.5" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => startEdit(c)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={busy}
                              onClick={() => handleDelete(c)}
                              className="text-status-danger hover:bg-status-danger/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">
              Nenhuma campanha criada ainda. Crie a primeira acima para exibir destaques patrocinados no guia.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
