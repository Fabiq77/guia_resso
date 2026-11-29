import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MinisiteRenderer } from '@/components/minisite/minisite-renderer';
import { getListingBySlug } from '@/lib/data/repository';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getListingBySlug(slug);
  if (!data) return { title: 'Profissional não encontrado' };

  const { listing } = data;
  return {
    title: `${listing.title}${listing.city ? ` em ${listing.city}` : ''}`,
    description:
      listing.short_description ||
      `${listing.title} no Guia Comercial Ressonantes Quânticos.`,
    openGraph: listing.cover_image_url
      ? { images: [{ url: listing.cover_image_url, alt: listing.title }] }
      : undefined,
  };
}

export default async function ListingMiniSitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getListingBySlug(slug);
  if (!data) notFound();

  const { listing, related } = data;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  const professionalLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: listing.title,
    description: listing.short_description || listing.description,
    url: `${siteUrl}/profissional/${listing.slug}`,
    image: listing.cover_image_url
      ? listing.cover_image_url.startsWith('http')
        ? listing.cover_image_url
        : `${siteUrl}${listing.cover_image_url}`
      : undefined,
    address:
      listing.city || listing.state
        ? {
            '@type': 'PostalAddress',
            streetAddress: listing.neighborhood ?? undefined,
            addressLocality: listing.city ?? undefined,
            addressRegion: listing.state ?? undefined,
            addressCountry: listing.country || 'BR',
          }
        : undefined,
  };

  if (listing.rating_avg !== null && listing.reviews_count > 0) {
    professionalLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: listing.rating_avg,
      reviewCount: listing.reviews_count,
    };
  }

  const breadcrumbItems: {
    '@type': string;
    position: number;
    name: string;
    item: string;
  }[] = [{ '@type': 'ListItem', position: 1, name: 'Início', item: siteUrl }];

  if (listing.category_slug && listing.category_name) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: listing.category_name,
      item: `${siteUrl}/categoria/${listing.category_slug}`,
    });
  }
  breadcrumbItems.push({
    '@type': 'ListItem',
    position: breadcrumbItems.length + 1,
    name: listing.title,
    item: `${siteUrl}/profissional/${listing.slug}`,
  });

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems,
  };

  const faqs = listing.minisite_config?.faqs ?? [];
  const faqLd =
    faqs.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer,
            },
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(professionalLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      {faqLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      )}
      <MinisiteRenderer listing={listing} related={related} />
    </>
  );
}
