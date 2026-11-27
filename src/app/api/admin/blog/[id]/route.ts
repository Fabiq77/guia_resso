import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/admin';
import { slugify } from '@/lib/utils';

const blogSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().max(160).optional(),
  excerpt: z.string().trim().max(400).optional().nullable(),
  content_markdown: z.string().trim().min(20),
  cover_image_url: z.string().trim().url('URL de capa inválida').or(z.literal('')).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  seo_title: z.string().trim().max(120).optional().nullable(),
  seo_description: z.string().trim().max(260).optional().nullable(),
  status: z.enum(['draft', 'published']).default('draft'),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ ok: false, error: 'ID inválido.' }, { status: 400 });
  }

  const parsed = blogSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const { admin } = auth;
  const { data: existing } = await admin
    .from('blog_posts')
    .select('slug, published_at')
    .eq('id', id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ ok: false, error: 'Artigo não encontrado.' }, { status: 404 });
  }

  const input = parsed.data;
  const slug = slugify(input.slug || input.title);
  const publishedAt =
    input.status === 'published'
      ? existing.published_at ?? new Date().toISOString()
      : existing.published_at;

  const { data, error } = await admin
    .from('blog_posts')
    .update({
      title: input.title,
      slug,
      excerpt: input.excerpt || null,
      content_markdown: input.content_markdown,
      cover_image_url: input.cover_image_url || null,
      category: input.category || null,
      tags: input.tags,
      seo_title: input.seo_title || null,
      seo_description: input.seo_description || null,
      status: input.status,
      published_at: publishedAt,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? 'Erro ao atualizar artigo.' },
      { status: 400 }
    );
  }

  revalidatePath('/');
  revalidatePath('/blog');
  revalidatePath(`/blog/${existing.slug}`);
  revalidatePath(`/blog/${slug}`);
  revalidatePath('/admin/blog');

  return NextResponse.json({ ok: true, post: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ ok: false, error: 'ID inválido.' }, { status: 400 });
  }

  const { admin } = auth;
  const { data: existing } = await admin
    .from('blog_posts')
    .select('slug')
    .eq('id', id)
    .maybeSingle();

  const { error } = await admin.from('blog_posts').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  revalidatePath('/');
  revalidatePath('/blog');
  if (existing?.slug) revalidatePath(`/blog/${existing.slug}`);
  revalidatePath('/admin/blog');

  return NextResponse.json({ ok: true });
}
