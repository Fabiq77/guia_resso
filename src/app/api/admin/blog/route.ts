import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/admin';
import { slugify } from '@/lib/utils';

const blogSchema = z.object({
  title: z.string().trim().min(3, 'Título obrigatório').max(160),
  slug: z.string().trim().max(160).optional(),
  excerpt: z.string().trim().max(400).optional().nullable(),
  content_markdown: z.string().trim().min(20, 'Conteúdo precisa de ao menos 20 caracteres'),
  cover_image_url: z.string().trim().url('URL de capa inválida').or(z.literal('')).optional().nullable(),
  category: z.string().trim().max(80).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  seo_title: z.string().trim().max(120).optional().nullable(),
  seo_description: z.string().trim().max(260).optional().nullable(),
  status: z.enum(['draft', 'published']).default('draft'),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const parsed = blogSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const slug = slugify(input.slug || input.title);
  if (!slug) {
    return NextResponse.json({ ok: false, error: 'Slug inválido.' }, { status: 400 });
  }

  const { admin } = auth;
  const { data, error } = await admin
    .from('blog_posts')
    .insert({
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
      published_at: input.status === 'published' ? new Date().toISOString() : null,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  revalidatePath('/');
  revalidatePath('/blog');
  revalidatePath(`/blog/${slug}`);
  revalidatePath('/admin/blog');

  return NextResponse.json({ ok: true, post: data }, { status: 201 });
}
