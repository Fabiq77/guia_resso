'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Globe, LayoutGrid, List, MapPin, Search, ShieldCheck, Star } from 'lucide-react';
import { CategoryIcon } from '@/components/directory/category-icon';
import { ListingCard } from '@/components/directory/listing-card';
import { Badge } from '@/components/ui/badge';
import type { CategoryWithCount, ListingSummary } from '@/lib/data/repository';
import { resolveCategoryPalette } from '@/lib/theme/category-palettes';

type ViewMode = 'grid' | 'list' | 'region';

export function DirectoryExplorer({
  categories,
  results,
  states,
  currentFilters,
}: {
  categories: CategoryWithCount[];
  results: ListingSummary[];
  states: string[];
  currentFilters: {
    q?: string;
    categoria?: string;
    estado?: string;
    cidade?: string;
    modalidade?: string;
  };
}) {
  const [view, setView] = useState<ViewMode>('grid');

  const regionGroups = useMemo(() => {
    const groups = new Map<string, ListingSummary[]>();
    for (const item of results) {
      const key =
        item.city && item.state
          ? `${item.city}, ${item.state}`
          : item.state
            ? item.state
            : item.service_mode.includes('online')
              ? 'Atendimento Online / Mundial'
              : 'Outras localidades';
      const arr = groups.get(key) ?? [];
      arr.push(item);
      groups.set(key, arr);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
  }, [results]);

  function buildFilterUrl(next: Partial<typeof currentFilters>) {
    const merged = { ...currentFilters, ...next };
    const sp = new URLSearchParams();
    if (merged.q) sp.set('q', merged.q);
    if (merged.categoria) sp.set('categoria', merged.categoria);
    if (merged.estado) sp.set('estado', merged.estado);
    if (merged.cidade) sp.set('cidade', merged.cidade);
    if (merged.modalidade) sp.set('modalidade', merged.modalidade);
    const qs = sp.toString();
    return qs ? `/ache-aqui?${qs}` : '/ache-aqui';
  }

  const hasFilters = Boolean(
    currentFilters.q ||
      currentFilters.categoria ||
      currentFilters.estado ||
      currentFilters.cidade ||
      currentFilters.modalidade
  );

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Sidebar Esquerda (estilo referência visual) */}
      <aside className="space-y-6 lg:col-span-3">
        <div className="rounded-2xl border border-hairline bg-surface p-5 shadow-xs space-y-5">
          <div>
            <p className="font-serif text-base font-semibold text-ink-strong">Filtrar por</p>
            <form action="/ache-aqui" method="GET" className="mt-3 space-y-2.5">
              {currentFilters.categoria && (
                <input type="hidden" name="categoria" value={currentFilters.categoria} />
              )}
              {currentFilters.modalidade && (
                <input type="hidden" name="modalidade" value={currentFilters.modalidade} />
              )}
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-ink-muted" />
                <input
                  type="search"
                  name="q"
                  defaultValue={currentFilters.q ?? ''}
                  placeholder="Buscar profissional ou dor..."
                  className="h-10 w-full rounded-xl border border-hairline bg-canvas pl-9 pr-3 text-xs text-ink-strong"
                />
              </div>
              <button
                type="submit"
                className="h-9 w-full rounded-xl bg-brand-primary text-xs font-semibold text-white hover:bg-brand-primary-hover cursor-pointer"
              >
                Aplicar busca
              </button>
            </form>
          </div>

          <div className="border-t border-hairline pt-4">
            <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Categorias
            </p>
            <ul className="space-y-1">
              <li>
                <Link
                  href={buildFilterUrl({ categoria: undefined })}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                    !currentFilters.categoria
                      ? 'bg-brand-primary text-white'
                      : 'text-ink-strong hover:bg-subtle'
                  }`}
                >
                  <span>Todas as categorias</span>
                </Link>
              </li>
              {categories.map((cat) => {
                const pal = resolveCategoryPalette(cat);
                const selected = currentFilters.categoria === cat.slug;
                return (
                  <li key={cat.id}>
                    <Link
                      href={buildFilterUrl({ categoria: cat.slug })}
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                        selected ? 'font-semibold text-white' : 'text-ink-strong hover:bg-subtle'
                      }`}
                      style={selected ? { backgroundColor: pal.hero_bg } : undefined}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: selected ? 'rgba(255,255,255,0.18)' : pal.soft_bg,
                          }}
                        >
                          <CategoryIcon
                            icon={cat.icon}
                            className="h-3.5 w-3.5"
                            style={{ color: selected ? '#FFFFFF' : pal.hero_bg }}
                          />
                        </span>
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span
                        className={`shrink-0 text-[11px] tabular-nums ${
                          selected ? 'text-white/80' : 'text-ink-muted'
                        }`}
                      >
                        {cat.listings_count}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="border-t border-hairline pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Modalidade
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { val: undefined, label: 'Todas' },
                { val: 'presencial', label: 'Presencial' },
                { val: 'online', label: 'Online' },
                { val: 'worldwide', label: 'Mundial' },
              ].map((m) => {
                const active = (currentFilters.modalidade || undefined) === m.val;
                return (
                  <Link
                    key={m.label}
                    href={buildFilterUrl({ modalidade: m.val })}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                      active
                        ? 'border-brand-primary bg-brand-primary text-white'
                        : 'border-hairline bg-canvas text-ink-muted hover:text-ink-strong'
                    }`}
                  >
                    {m.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {states.length > 0 && (
            <div className="border-t border-hairline pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Estados
              </p>
              <div className="flex flex-wrap gap-1.5">
                {states.map((st) => {
                  const active = currentFilters.estado === st;
                  return (
                    <Link
                      key={st}
                      href={buildFilterUrl({ estado: active ? undefined : st })}
                      className={`rounded-lg border px-2 py-0.5 text-xs ${
                        active
                          ? 'border-brand-primary bg-brand-primary text-white'
                          : 'border-hairline bg-canvas text-ink-strong hover:bg-subtle'
                      }`}
                    >
                      {st}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Resultados à Direita */}
      <div className="space-y-6 lg:col-span-9">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
          <p className="text-sm text-ink-muted tabular-nums">
            <strong className="text-ink-strong">{results.length}</strong>{' '}
            {results.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}
            {hasFilters && (
              <>
                {' · '}
                <Link href="/ache-aqui" className="font-medium text-brand-primary underline">
                  Limpar filtros
                </Link>
              </>
            )}
          </p>

          <div
            role="group"
            aria-label="Modo de visualização"
            className="inline-flex rounded-xl border border-hairline bg-surface p-1"
          >
            <button
              type="button"
              onClick={() => setView('grid')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                view === 'grid'
                  ? 'bg-brand-primary text-white'
                  : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grade
            </button>
            <button
              type="button"
              onClick={() => setView('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                view === 'list'
                  ? 'bg-brand-primary text-white'
                  : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Lista
            </button>
            <button
              type="button"
              onClick={() => setView('region')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                view === 'region'
                  ? 'bg-brand-primary text-white'
                  : 'text-ink-muted hover:text-ink-strong'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              Por Região
            </button>
          </div>
        </div>

        {results.length === 0 ? (
          <div className="rounded-2xl border border-hairline bg-surface p-8 text-center">
            <p className="font-serif text-xl font-semibold text-ink-strong">
              Nenhum profissional encontrado com esses filtros.
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Tente ampliar a busca removendo a cidade ou escolhendo atendimento online.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/ache-aqui"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-medium text-white"
              >
                Ver todos os profissionais
              </Link>
              <Link
                href="/quero-ser-anunciante"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-hairline bg-canvas px-4 text-sm font-medium text-ink-strong"
              >
                Anunciar nesta categoria
              </Link>
            </div>
          </div>
        ) : view === 'grid' ? (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        ) : view === 'list' ? (
          <div className="space-y-4">
            {results.map((item) => {
              const pal = resolveCategoryPalette({
                slug: item.category_slug ?? '',
                theme_palette: item.category_palette ?? undefined,
              });
              const loc = [item.city, item.state].filter(Boolean).join(', ');
              return (
                <Link
                  key={item.id}
                  href={`/profissional/${item.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-xs transition-colors hover:border-brand-primary/35 sm:flex-row"
                >
                  <div className="relative aspect-[16/10] w-full shrink-0 bg-subtle sm:w-52 sm:aspect-auto">
                    {item.cover_image_url ? (
                      <Image
                        src={item.cover_image_url}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 100vw, 208px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full min-h-36 items-center justify-center font-serif text-3xl text-brand-primary/35">
                        {item.title.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-2 p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {item.category_name && (
                            <span
                              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                              style={{ backgroundColor: pal.hero_bg }}
                            >
                              {item.category_name}
                            </span>
                          )}
                          {(item.featured || item.verified_badge !== 'standard') && (
                            <Badge variant="accent">
                              <ShieldCheck className="h-3 w-3" />
                              Curadoria
                            </Badge>
                          )}
                        </div>
                        {item.rating_avg !== null && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-strong tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-brand-accent text-brand-accent" />
                            {item.rating_avg.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 font-serif text-xl font-semibold text-ink-strong group-hover:text-brand-primary">
                        {item.title}
                      </h3>
                      {item.short_description && (
                        <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
                          {item.short_description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between border-t border-hairline pt-2 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        {loc ? (
                          <>
                            <MapPin className="h-3.5 w-3.5 text-brand-primary" />
                            {loc}
                          </>
                        ) : (
                          <>
                            <Globe className="h-3.5 w-3.5 text-brand-primary" />
                            Atendimento Online
                          </>
                        )}
                      </span>
                      {item.session_price && (
                        <span className="font-semibold text-ink-strong tabular-nums">
                          {item.session_price}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="space-y-8">
            {regionGroups.map(([region, items]) => (
              <section key={region} className="space-y-4">
                <div className="flex items-center justify-between border-b border-hairline pb-2">
                  <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink-strong">
                    <MapPin className="h-4 w-4 text-brand-primary" />
                    {region}
                  </h2>
                  <span className="text-xs font-medium text-ink-muted tabular-nums">
                    {items.length} {items.length === 1 ? 'perfil' : 'perfis'}
                  </span>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  {items.map((item) => (
                    <ListingCard key={item.id} listing={item} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
