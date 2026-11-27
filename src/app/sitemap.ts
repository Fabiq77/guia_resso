import type { MetadataRoute } from 'next';
import { getAllSitemapEntries } from '@/lib/data/repository';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const { categories, listings, posts, catCityPairs } = await getAllSitemapEntries();

  const staticRoutes = [
    '',
    '/ache-aqui',
    '/blog',
    '/cupons',
    '/quero-ser-anunciante',
    '/contato',
    '/links',
    '/termos-de-uso',
    '/termos-de-adesao',
    '/politicas-de-privacidade',
    '/politica-de-cookies',
  ].map((p) => ({
    url: `${siteUrl}${p}`,
    changeFrequency: 'weekly' as const,
    priority: p === '' ? 1 : 0.7,
  }));

  const categoryRoutes = categories.map((c) => ({
    url: `${siteUrl}/categoria/${c.slug}`,
    changeFrequency: 'weekly' as const,
    priority: 0.85,
  }));

  const catCityRoutes = catCityPairs.map((pair) => ({
    url: `${siteUrl}/categoria/${pair.cat}/${pair.state}/${pair.city}`,
    changeFrequency: 'weekly' as const,
    priority: 0.75,
  }));

  const listingRoutes = listings.map((l) => ({
    url: `${siteUrl}/profissional/${l.slug}`,
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }));

  const blogRoutes = posts.map((p) => ({
    url: `${siteUrl}/blog/${p.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...catCityRoutes, ...listingRoutes, ...blogRoutes];
}
