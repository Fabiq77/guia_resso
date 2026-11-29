import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ListingCard } from '@/components/directory/listing-card';
import { SearchBar } from '@/components/directory/search-bar';
import { SponsoredSlot } from '@/components/directory/sponsored-slot';
import { SpotlightBanner } from '@/components/directory/spotlight-banner';
import {
  getActiveCampaigns,
  getCategoriesWithCounts,
  getCategoryBySlug,
  searchListings,
} from '@/lib/data/repository';
import { resolveCategoryPalette } from '@/lib/theme/category-palettes';
import { slugify } from '@/lib/utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = await getCategoryBySlug(slug);
  if (!cat) return { title: 'Categoria não encontrada' };

  return {
    title: cat.seo_title || cat.name,
    description: cat.seo_description || cat.description || undefined,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [category, allCategories, listings, categoryCampaigns] = await Promise.all([
    getCategoryBySlug(slug),
    getCategoriesWithCounts(),
    searchListings({ category: slug }),
    getActiveCampaigns('category_banner', { categorySlug: slug, limit: 2 }),
  ]);

  if (!category) notFound();

  const cityLinks = new Map<string, { label: string; stateSlug: string; citySlug: string }>();
  for (const l of listings) {
    if (l.city && l.state) {
      const stateSlug = slugify(l.state);
      const citySlug = slugify(l.city);
      cityLinks.set(`${stateSlug}/${citySlug}`, {
        label: `${l.city} (${l.state})`,
        stateSlug,
        citySlug,
      });
    }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Ache Aqui', item: `${siteUrl}/ache-aqui` },
      {
        '@type': 'ListItem',
        position: 3,
        name: category.name,
        item: `${siteUrl}/categoria/${category.slug}`,
      },
    ],
  };

  const palette = resolveCategoryPalette(category);
  const catSpotlightCampaign = categoryCampaigns[0] ?? null;
  const catSpotlightListing = catSpotlightCampaign?.listing ?? listings[0] ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
        <Link href="/" className="hover:text-brand-primary">
          Início
        </Link>{' '}
        /{' '}
        <Link href="/ache-aqui" className="hover:text-brand-primary">
          Ache Aqui
        </Link>{' '}
        / <span className="font-medium text-ink-strong">{category.name}</span>
      </nav>

      <div
        className="mt-4 rounded-3xl border p-6 sm:p-8"
        style={{ backgroundColor: palette.soft_bg, borderColor: palette.border_tint }}
      >
        <div className="max-w-3xl space-y-3">
          <span
            className="inline-flex rounded-full px-3 py-1 text-xs font-semibold text-white"
            style={{ backgroundColor: palette.hero_bg }}
          >
            Categoria Curada
          </span>
          <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-4xl">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              {category.description}
            </p>
          )}
        </div>

        <div className="mt-6">
          <SearchBar categories={allCategories} initialCategory={category.slug} compact />
        </div>
      </div>

      {cityLinks.size > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-ink-muted">Cidades nesta categoria:</span>
          {Array.from(cityLinks.values()).map((c) => (
            <Link
              key={`${c.stateSlug}/${c.citySlug}`}
              href={`/categoria/${category.slug}/${c.stateSlug}/${c.citySlug}`}
              className="rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-medium text-ink-muted hover:border-brand-primary/40 hover:text-brand-primary"
            >
              {c.label}
            </Link>
          ))}
        </div>
      )}

      {catSpotlightListing && (
        <div className="mt-7 space-y-4">
          <SpotlightBanner
            listing={catSpotlightListing}
            campaignId={catSpotlightCampaign?.campaign_id}
            eyebrow={
              catSpotlightCampaign
                ? `Destaque Patrocinado · ${category.name}`
                : `Em destaque em ${category.name}`
            }
          />
          {categoryCampaigns.length > 1 && (
            <SponsoredSlot
              campaigns={categoryCampaigns.slice(1)}
              placement="category_banner"
            />
          )}
        </div>
      )}

      <div className="mt-8">
        {listings.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((item) => (
              <ListingCard key={item.id} listing={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-hairline bg-surface p-8 text-center">
            <p className="font-serif text-xl font-semibold text-ink-strong">
              Ainda não há profissionais publicados em {category.name}.
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              Seja um dos primeiros anunciantes verificados deste segmento com visibilidade prioritária.
            </p>
            <Link
              href="/quero-ser-anunciante"
              className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white"
            >
              Quero anunciar em {category.name}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
