import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getBlogPostBySlug } from '@/lib/data/repository';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) return { title: 'Artigo não encontrado' };

  return {
    title: post.seo_title || post.title,
    description: post.seo_description || post.excerpt || undefined,
    openGraph: post.cover_image_url
      ? { type: 'article', images: [{ url: post.cover_image_url, alt: post.title }] }
      : { type: 'article' },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();

  const words = post.content_markdown.split(/\s+/).filter(Boolean).length;
  const readMinutes = Math.max(1, Math.round(words / 200));
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt || undefined,
    datePublished: post.published_at || undefined,
    url: `${siteUrl}/blog/${post.slug}`,
    image: post.cover_image_url
      ? post.cover_image_url.startsWith('http')
        ? post.cover_image_url
        : `${siteUrl}${post.cover_image_url}`
      : undefined,
  };

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
        <Link href="/" className="hover:text-brand-primary">
          Início
        </Link>{' '}
        /{' '}
        <Link href="/blog" className="hover:text-brand-primary">
          Blog
        </Link>{' '}
        / <span className="font-medium text-ink-strong">{post.title}</span>
      </nav>

      <header className="mt-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {post.category && <Badge variant="accent">{post.category}</Badge>}
          <span className="text-xs text-ink-muted tabular-nums">
            Leitura aproximada: {readMinutes} min
          </span>
        </div>

        <h1 className="font-serif text-3xl font-semibold leading-tight text-ink-strong sm:text-4xl">
          {post.title}
        </h1>
      </header>

      {post.cover_image_url && (
        <div className="relative mt-7 aspect-[16/9] w-full overflow-hidden rounded-3xl border border-hairline bg-subtle">
          <Image
            src={post.cover_image_url}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>
      )}

      <div className="mt-8 space-y-5 whitespace-pre-line text-base leading-relaxed text-ink-strong/90">
        {post.content_markdown}
      </div>

      <div className="mt-12 rounded-2xl border border-hairline bg-surface p-6">
        <p className="font-serif text-xl font-semibold text-ink-strong">
          Procurando acompanhamento profissional?
        </p>
        <p className="mt-1.5 text-sm text-ink-muted">
          Explore nosso guia com curadoria para atendimento presencial ou online.
        </p>
        <Link
          href="/ache-aqui"
          className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover"
        >
          Explorar o Guia Comercial <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
