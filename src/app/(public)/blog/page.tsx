import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { getBlogPosts } from '@/lib/data/repository';

export const metadata: Metadata = {
  title: 'Blog — Conteúdos e Descobertas',
  description:
    'Artigos sobre terapias, autoconhecimento, expansão da consciência, negócios e bem-estar.',
};

export default async function BlogIndexPage() {
  const posts = await getBlogPosts();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-3xl space-y-2">
        <Badge variant="primary">Blog Editorial</Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-4xl">
          Conteúdos &amp; Descobertas
        </h1>
        <p className="text-sm text-ink-muted sm:text-base">
          Reflexões práticas, estudos e orientações dos profissionais do Guia Ressonantes Quânticos.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {posts.map((post) => (
          <Link key={post.id} href={`/blog/${post.slug}`} className="group">
            <Card className="h-full overflow-hidden transition-transform duration-150 group-hover:-translate-y-0.5">
              <div className="relative aspect-[16/10] w-full bg-subtle">
                {post.cover_image_url ? (
                  <Image
                    src={post.cover_image_url}
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center font-serif text-2xl text-brand-primary/40">
                    Blog
                  </div>
                )}
              </div>
              <CardContent className="space-y-2 pt-5">
                {post.category && (
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-accent">
                    {post.category}
                  </span>
                )}
                <h2 className="font-serif text-xl font-semibold leading-snug text-ink-strong group-hover:text-brand-primary">
                  {post.title}
                </h2>
                {post.excerpt && (
                  <p className="line-clamp-3 text-sm leading-relaxed text-ink-muted">
                    {post.excerpt}
                  </p>
                )}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
