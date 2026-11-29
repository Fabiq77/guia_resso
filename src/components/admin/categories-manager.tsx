'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Edit3, Palette, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  CATEGORY_PALETTE_PRESETS,
  DEFAULT_CATEGORY_PALETTE,
  resolveCategoryPalette,
} from '@/lib/theme/category-palettes';
import type { Category, CategoryFieldDef, CategoryThemePalette } from '@/types/database';

type CategoryRow = Category & { listings_count: number };

interface DraftField extends Omit<CategoryFieldDef, 'options'> {
  optionsText: string;
}

const ICON_OPTIONS = [
  'heart-pulse',
  'stethoscope',
  'scale',
  'building-2',
  'sparkles',
  'graduation-cap',
  'shopping-bag',
  'briefcase',
];

function emptyField(): DraftField {
  return {
    key: '',
    label: '',
    type: 'text',
    placeholder: '',
    required: false,
    optionsText: '',
  };
}

export function CategoriesManager({ categories }: { categories: CategoryRow[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState('');
  const [description, setDescription] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [icon, setIcon] = useState('briefcase');
  const [sortOrder, setSortOrder] = useState('0');
  const [active, setActive] = useState(true);
  const [fields, setFields] = useState<DraftField[]>([]);
  const [palette, setPalette] = useState<CategoryThemePalette>(DEFAULT_CATEGORY_PALETTE);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName('');
    setSlug('');
    setParentId('');
    setDescription('');
    setSeoTitle('');
    setSeoDescription('');
    setIcon('briefcase');
    setSortOrder('0');
    setActive(true);
    setFields([]);
    setPalette(DEFAULT_CATEGORY_PALETTE);
    setMessage(null);
  }

  function startEdit(cat: CategoryRow) {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setParentId(cat.parent_id ?? '');
    setDescription(cat.description ?? '');
    setSeoTitle(cat.seo_title ?? '');
    setSeoDescription(cat.seo_description ?? '');
    setIcon(cat.icon ?? 'briefcase');
    setSortOrder(String(cat.sort_order));
    setActive(cat.active);
    setFields(
      (cat.field_schema ?? []).map((f) => ({
        key: f.key,
        label: f.label,
        type: f.type,
        placeholder: f.placeholder ?? '',
        required: Boolean(f.required),
        optionsText: (f.options ?? []).join(', '),
      }))
    );
    const resolved = resolveCategoryPalette(cat);
    setPalette({
      hero_bg: resolved.hero_bg,
      accent: resolved.accent,
      soft_bg: resolved.soft_bg,
      border_tint: resolved.border_tint,
    });
    setMessage(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);

    const payload = {
      name,
      slug: slug || undefined,
      parent_id: parentId || null,
      description: description || null,
      seo_title: seoTitle || null,
      seo_description: seoDescription || null,
      icon,
      sort_order: Number(sortOrder) || 0,
      active,
      theme_palette: palette,
      field_schema: fields
        .filter((f) => f.key.trim() && f.label.trim())
        .map((f) => ({
          key: f.key.trim().toLowerCase(),
          label: f.label.trim(),
          type: f.type,
          placeholder: f.placeholder?.trim() || undefined,
          required: Boolean(f.required),
          options:
            f.type === 'select'
              ? f.optionsText
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
              : undefined,
        })),
    };

    try {
      const endpoint = editingId
        ? `/api/admin/categories/${editingId}`
        : '/api/admin/categories';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage(json.error ?? 'Erro ao salvar categoria.');
        return;
      }
      resetForm();
      setMessage('Categoria salva com sucesso.');
      router.refresh();
    } catch {
      setMessage('Erro de rede ao salvar.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(cat: CategoryRow) {
    if (!window.confirm(`Excluir a categoria "${cat.name}"?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage(json.error ?? 'Erro ao excluir categoria.');
        return;
      }
      if (editingId === cat.id) resetForm();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-5">
        {categories.map((cat) => {
          const catPal = resolveCategoryPalette(cat);
          return (
            <Card key={cat.id}>
              <CardContent className="flex items-start justify-between gap-3 pt-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-block h-3.5 w-3.5 rounded-full border border-hairline"
                      style={{ backgroundColor: catPal.hero_bg }}
                      title={`Hero ${catPal.hero_bg}`}
                    />
                    <span
                      className="inline-block h-3.5 w-3.5 rounded-full border border-hairline"
                      style={{ backgroundColor: catPal.accent }}
                      title={`Acento ${catPal.accent}`}
                    />
                    <Badge variant={cat.active ? 'success' : 'neutral'}>
                      {cat.active ? 'Ativa' : 'Inativa'}
                    </Badge>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {cat.listings_count} anúncios · {(cat.field_schema ?? []).length} campos
                    </span>
                  </div>
                  <p className="font-serif text-base font-semibold text-ink-strong">{cat.name}</p>
                  <p className="text-xs text-ink-muted">/{cat.slug}</p>
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="outline" onClick={() => startEdit(cat)}>
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(cat)}
                    className="text-status-danger hover:bg-status-danger/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="lg:col-span-7">
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-ink-strong">
            {editingId ? 'Editar Categoria' : 'Nova Categoria'}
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
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Slug (opcional)
                </label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-gerado-do-nome"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Categoria pai
                </label>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                >
                  <option value="">Macro categoria (raiz)</option>
                  {categories
                    .filter((c) => c.id !== editingId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Ícone</label>
                <select
                  value={icon}
                  onChange={(e) => setIcon(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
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

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Descrição</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-surface p-3 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">SEO Title</label>
                <input
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  SEO Description
                </label>
                <input
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
            </div>

            {/* Paleta Temática da Categoria */}
            <div className="space-y-3 rounded-2xl border border-hairline bg-canvas p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-strong">
                  <Palette className="h-4 w-4 text-brand-primary" />
                  Paleta Cromática da Categoria (`theme_palette`)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(CATEGORY_PALETTE_PRESETS).map(([presetSlug, presetVal]) => (
                    <button
                      key={presetSlug}
                      type="button"
                      onClick={() => setPalette(presetVal)}
                      title={presetSlug}
                      className="h-5 w-5 rounded-full border border-white shadow-xs cursor-pointer"
                      style={{ backgroundColor: presetVal.hero_bg }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                {(
                  [
                    ['hero_bg', 'Fundo Hero'],
                    ['accent', 'Acento'],
                    ['soft_bg', 'Fundo Suave'],
                    ['border_tint', 'Borda'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] text-ink-muted">{label}</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={palette[key]}
                        onChange={(e) => setPalette((p) => ({ ...p, [key]: e.target.value }))}
                        className="h-9 w-10 shrink-0 rounded-lg border border-hairline bg-surface p-0.5 cursor-pointer"
                      />
                      <input
                        value={palette[key]}
                        onChange={(e) => setPalette((p) => ({ ...p, [key]: e.target.value }))}
                        className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 font-mono text-xs"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Preview ao vivo */}
              <div
                className="flex items-center justify-between rounded-xl px-4 py-3 text-white"
                style={{ backgroundColor: palette.hero_bg }}
              >
                <div>
                  <span
                    className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    style={{ backgroundColor: palette.accent, color: '#FFFFFF' }}
                  >
                    {name || 'Prévia da Categoria'}
                  </span>
                  <p className="mt-1 font-serif text-sm font-semibold">
                    Bloco Hero &amp; Faixa Curva do Card
                  </p>
                </div>
                <span
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: palette.soft_bg,
                    color: palette.hero_bg,
                    border: `1px solid ${palette.border_tint}`,
                  }}
                >
                  Botão
                </span>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-ink-strong cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 accent-brand-primary"
              />
              Categoria ativa no site público
            </label>

            {/* Construtor de field_schema JSONB */}
            <div className="space-y-3 rounded-2xl border border-hairline bg-canvas p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-ink-strong">
                    Campos Dinâmicos do Segmento (`field_schema`)
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    Ex.: OAB, CRECI, CRP, Convênios, Plantão 24h.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setFields((prev) => [...prev, emptyField()])}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar campo
                </Button>
              </div>

              {fields.map((field, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-hairline bg-surface p-3"
                >
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      value={field.key}
                      onChange={(e) =>
                        setFields((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, key: e.target.value } : item
                          )
                        )
                      }
                      placeholder="chave_snake_case"
                      className="h-9 rounded-lg border border-hairline px-2.5 text-xs font-mono"
                    />
                    <input
                      value={field.label}
                      onChange={(e) =>
                        setFields((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Rótulo exibido"
                      className="h-9 rounded-lg border border-hairline px-2.5 text-xs"
                    />
                    <select
                      value={field.type}
                      onChange={(e) =>
                        setFields((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, type: e.target.value as CategoryFieldDef['type'] }
                              : item
                          )
                        )
                      }
                      className="h-9 rounded-lg border border-hairline px-2 text-xs"
                    >
                      <option value="text">Texto</option>
                      <option value="url">URL</option>
                      <option value="boolean">Sim / Não</option>
                      <option value="select">Lista (Select)</option>
                    </select>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      value={field.placeholder ?? ''}
                      onChange={(e) =>
                        setFields((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, placeholder: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Placeholder opcional"
                      className="h-9 rounded-lg border border-hairline px-2.5 text-xs"
                    />
                    {field.type === 'select' && (
                      <input
                        value={field.optionsText}
                        onChange={(e) =>
                          setFields((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, optionsText: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Opções separadas por vírgula"
                        className="h-9 rounded-lg border border-hairline px-2.5 text-xs"
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-xs text-ink-muted cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(field.required)}
                        onChange={(e) =>
                          setFields((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, required: e.target.checked } : item
                            )
                          )
                        }
                        className="accent-brand-primary"
                      />
                      Obrigatório
                    </label>
                    <button
                      type="button"
                      onClick={() => setFields((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-xs text-status-danger hover:underline cursor-pointer"
                    >
                      Remover campo
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {message && <p className="text-xs font-medium text-brand-primary">{message}</p>}

            <Button type="submit" disabled={busy}>
              {busy ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Criar categoria'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
