import type { Metadata } from 'next';
import Link from 'next/link';
import { ListingCard } from '@/components/directory/listing-card';
import { SearchBar } from '@/components/directory/search-bar';
import { SponsoredSlot } from '@/components/directory/sponsored-slot';
import { Badge } from '@/components/ui/badge';
import {
  getActiveCampaigns,
  getCategoriesWithCounts,
  getFilterFacets,
  logSearchQuery,
  searchListings,
} from '@/lib/data/repository';

export const metadata: Metadata = {
  title: 'Ache Aqui — Buscar Profissionais e Negócios',
  description:
    'Filtre por categoria, especialidade, cidade, estado ou atendimento online no Guia Comercial Ressonantes Quânticos.',
};

export default async function AcheAquiPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    categoria?: string;
    estado?: string;
    cidade?: string;
    modalidade?: string;
  }>;
}) {
  const sp = await searchParams;
  const [categories, facets, results, searchCampaigns] = await Promise.all([
    getCategoriesWithCounts(),
    getFilterFacets(),
    searchListings({
      q: sp.q,
      category: sp.categoria,
      state: sp.estado,
      city: sp.cidade,
      mode: sp.modalidade,
    }),
    getActiveCampaigns('search_top', { categorySlug: sp.categoria, limit: 2 }),
  ]);

  const hasFilters = Boolean(sp.q || sp.categoria || sp.estado || sp.cidade || sp.modalidade);
  if (hasFilters) {
    await logSearchQuery({
      query: sp.q,
      categorySlug: sp.categoria,
      city: sp.cidade || sp.estado,
      serviceMode: sp.modalidade,
      resultsCount: results.length,
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-3xl space-y-2">
        <Badge variant="primary">Diretório Curado</Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-4xl">
          Ache Aqui o profissional ideal
        </h1>
        <p className="text-sm text-ink-muted sm:text-base">
          Combine necessidade, categoria, localização ou atendimento online para encontrar
          profissionais avaliados.
        </p>
      </div>

      <div className="mt-6">
        <SearchBar
          categories={categories}
          initialQuery={sp.q ?? ''}
          initialCategory={sp.categoria ?? ''}
          initialCity={sp.cidade ?? sp.estado ?? ''}
          initialMode={sp.modalidade ?? ''}
          compact
        />
      </div>

      {/* Filtros rápidos de categorias */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href="/ache-aqui"
          className={`rounded-full border px-3 py-1 text-xs font-medium ${
            !sp.categoria
              ? 'border-brand-primary bg-brand-primary text-white'
              : 'border-hairline bg-surface text-ink-muted hover:text-brand-primary'
          }`}
        >
          Todas
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.slug}
            href={`/ache-aqui?categoria=${cat.slug}`}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              sp.categoria === cat.slug
                ? 'border-brand-primary bg-brand-primary text-white'
                : 'border-hairline bg-surface text-ink-muted hover:text-brand-primary'
            }`}
          >
            {cat.name} ({cat.listings_count})
          </Link>
        ))}
      </div>

      {/* Resumo de resultados + estados */}
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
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

        {facets.states.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-ink-muted">Estados:</span>
            {facets.states.slice(0, 6).map((st) => (
              <Link
                key={st}
                href={`/ache-aqui?estado=${encodeURIComponent(st)}`}
                className="rounded-lg bg-subtle px-2 py-0.5 text-ink-strong hover:bg-hairline"
              >
                {st}
              </Link>
            ))}
          </div>
        )}
      </div>

      {searchCampaigns.length > 0 && (
        <div className="mt-6">
          <SponsoredSlot campaigns={searchCampaigns} placement="search_top" />
        </div>
      )}

      {results.length > 0 ? (
        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-hairline bg-surface p-8 text-center">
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
      )}
    </div>
  );
}
