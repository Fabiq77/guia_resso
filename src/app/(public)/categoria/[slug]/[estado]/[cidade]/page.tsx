import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ListingCard } from '@/components/directory/listing-card';
import { Badge } from '@/components/ui/badge';
import { getCategoryBySlug, searchListings } from '@/lib/data/repository';

function humanizeSlug(slug: string): string {
  return decodeURIComponent(slug)
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; estado: string; cidade: string }>;
}): Promise<Metadata> {
  const { slug, estado, cidade } = await params;
  const cat = await getCategoryBySlug(slug);
  if (!cat) return { title: 'Página não encontrada' };

  const cityName = humanizeSlug(cidade);
  const stateName = humanizeSlug(estado);
  return {
    title: `${cat.name} em ${cityName} (${stateName})`,
    description: `Encontre profissionais verificados de ${cat.name} em ${cityName}, ${stateName} ou com atendimento online no Guia Ressonantes Quânticos.`,
  };
}

export default async function CategoryCityPage({
  params,
}: {
  params: Promise<{ slug: string; estado: string; cidade: string }>;
}) {
  const { slug, estado, cidade } = await params;
  const [category, listings] = await Promise.all([
    getCategoryBySlug(slug),
    searchListings({ category: slug, state: estado, city: cidade }),
  ]);

  if (!category) notFound();

  const cityName = listings[0]?.city ?? humanizeSlug(cidade);
  const stateName = listings[0]?.state ?? humanizeSlug(estado);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: siteUrl },
      {
        '@type': 'ListItem',
        position: 2,
        name: category.name,
        item: `${siteUrl}/categoria/${category.slug}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: `${cityName}, ${stateName}`,
        item: `${siteUrl}/categoria/${category.slug}/${estado}/${cidade}`,
      },
    ],
  };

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
        <Link href={`/categoria/${category.slug}`} className="hover:text-brand-primary">
          {category.name}
        </Link>{' '}
        / <span className="font-medium text-ink-strong">{cityName}</span>
      </nav>

      <div className="mt-4 max-w-3xl space-y-2">
        <Badge variant="primary">Guia Local · SEO Programático</Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-4xl">
          {category.name} em {cityName}, {stateName}
        </h1>
        <p className="text-sm text-ink-muted sm:text-base">
          Profissionais e negócios com curadoria por confiança atendendo em {cityName} ou online.
        </p>
      </div>

      {listings.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((item) => (
            <ListingCard key={item.id} listing={item} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-hairline bg-surface p-8 text-center">
          <p className="font-serif text-xl font-semibold text-ink-strong">
            Ainda não temos perfis cadastrados em {cityName} para {category.name}.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              href={`/categoria/${category.slug}`}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-medium text-white"
            >
              Ver todos em {category.name}
            </Link>
            <Link
              href="/ache-aqui?modalidade=online"
              className="inline-flex h-10 items-center justify-center rounded-xl border border-hairline bg-canvas px-4 text-sm font-medium text-ink-strong"
            >
              Ver atendimento Online
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
