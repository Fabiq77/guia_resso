import type { Metadata } from 'next';
import { DirectoryExplorer } from '@/components/directory/directory-explorer';
import { SearchBar } from '@/components/directory/search-bar';
import { SponsoredSlot } from '@/components/directory/sponsored-slot';
import { SpotlightBanner } from '@/components/directory/spotlight-banner';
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

  const hasFilters = Boolean(
    sp.q || sp.categoria || sp.estado || sp.cidade || sp.modalidade
  );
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

      {searchCampaigns.length > 0 && (
        <div className="mt-7 space-y-4">
          <SpotlightBanner
            listing={searchCampaigns[0].listing}
            campaignId={searchCampaigns[0].campaign_id}
            eyebrow="Destaque Patrocinado"
          />
          {searchCampaigns.length > 1 && (
            <SponsoredSlot campaigns={searchCampaigns.slice(1)} placement="search_top" />
          )}
        </div>
      )}

      <div className="mt-8">
        <DirectoryExplorer
          categories={categories}
          results={results}
          states={facets.states}
          currentFilters={sp}
        />
      </div>
    </div>
  );
}
