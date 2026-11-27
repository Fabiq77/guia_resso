'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { AdminCouponItem } from '@/lib/admin/queries';

export function CouponsManager({
  coupons,
  listings,
}: {
  coupons: AdminCouponItem[];
  listings: { id: string; title: string; slug: string }[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [listingId, setListingId] = useState('');
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [discountLabel, setDiscountLabel] = useState('');
  const [description, setDescription] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [active, setActive] = useState(true);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setListingId('');
    setTitle('');
    setCode('');
    setDiscountLabel('');
    setDescription('');
    setExternalUrl('');
    setExpiresAt('');
    setActive(true);
    setMessage(null);
  }

  function startEdit(c: AdminCouponItem) {
    setEditingId(c.id);
    setListingId(c.listing_id ?? '');
    setTitle(c.title);
    setCode(c.code ?? '');
    setDiscountLabel(c.discount_label ?? '');
    setDescription(c.description ?? '');
    setExternalUrl(c.external_url ?? '');
    setExpiresAt(c.expires_at ? c.expires_at.slice(0, 10) : '');
    setActive(c.active);
    setMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const endpoint = editingId ? `/api/admin/coupons/${editingId}` : '/api/admin/coupons';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listing_id: listingId || null,
          title,
          code: code || null,
          discount_label: discountLabel || null,
          description: description || null,
          external_url: externalUrl || null,
          expires_at: expiresAt ? `${expiresAt}T23:59:59.000Z` : null,
          active,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage(json.error ?? 'Erro ao salvar cupom.');
        return;
      }
      resetForm();
      setMessage('Cupom salvo com sucesso.');
      router.refresh();
    } catch {
      setMessage('Erro de conexão.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(c: AdminCouponItem) {
    if (!window.confirm(`Excluir o cupom "${c.title}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
      if (res.ok) {
        if (editingId === c.id) resetForm();
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-5">
        {coupons.length > 0 ? (
          coupons.map((c) => (
            <Card key={c.id}>
              <CardContent className="flex items-start justify-between gap-3 pt-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={c.active ? 'success' : 'neutral'}>
                      {c.active ? 'Ativo' : 'Inativo'}
                    </Badge>
                    {c.discount_label && <Badge variant="accent">{c.discount_label}</Badge>}
                    {c.code && (
                      <code className="rounded-md bg-subtle px-2 py-0.5 font-mono text-xs text-brand-primary">
                        {c.code}
                      </code>
                    )}
                  </div>
                  <p className="font-serif text-base font-semibold text-ink-strong">{c.title}</p>
                  <p className="text-xs text-ink-muted">
                    {c.listing ? `Anúncio: ${c.listing.title}` : 'Cupom geral do Guia'}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="outline" onClick={() => startEdit(c)}>
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(c)}
                    className="text-status-danger hover:bg-status-danger/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        ) : (
          <Card>
            <CardContent className="py-8 text-center text-sm text-ink-muted">
              Nenhum cupom cadastrado ainda.
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="lg:col-span-7">
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-ink-strong">
            {editingId ? 'Editar Cupom' : 'Novo Cupom'}
          </h2>
          {editingId && (
            <Button size="sm" variant="ghost" onClick={resetForm}>
              Cancelar edição
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Anúncio vinculado (opcional)
              </label>
              <select
                value={listingId}
                onChange={(e) => setListingId(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
              >
                <option value="">Cupom institucional (sem anúncio específico)</option>
                {listings.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Título *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Código</label>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="RESSONANTES15"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 font-mono text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Selo de desconto
                </label>
                <input
                  value={discountLabel}
                  onChange={(e) => setDiscountLabel(e.target.value)}
                  placeholder="15% OFF"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Validade</label>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Descrição</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-surface p-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                URL externa (opcional)
              </label>
              <input
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://..."
                className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-strong cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 accent-brand-primary"
              />
              Cupom ativo
            </label>

            {message && <p className="text-xs font-medium text-brand-primary">{message}</p>}

            <Button type="submit" disabled={busy}>
              {busy ? 'Salvando...' : editingId ? 'Salvar cupom' : 'Criar cupom'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
