import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/admin';
import { slugify } from '@/lib/utils';
import { categoryThemePaletteSchema } from '@/lib/validation/entitlements';

const fieldDefSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, 'Chave do campo obrigatória')
    .max(50)
    .regex(/^[a-z0-9_]+$/, 'Chave deve usar apenas letras minúsculas, números e _'),
  label: z.string().trim().min(1, 'Rótulo obrigatório').max(80),
  type: z.enum(['text', 'url', 'boolean', 'select']),
  placeholder: z.string().trim().max(120).optional(),
  required: z.boolean().optional(),
  options: z.array(z.string().trim().min(1).max(80)).optional(),
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nome obrigatório').max(80),
  slug: z.string().trim().max(100).optional(),
  parent_id: z.string().uuid().optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  seo_title: z.string().trim().max(120).optional().nullable(),
  seo_description: z.string().trim().max(260).optional().nullable(),
  icon: z.string().trim().max(40).optional().nullable(),
  field_schema: z.array(fieldDefSchema).default([]),
  theme_palette: categoryThemePaletteSchema,
  sort_order: z.number().int().min(0).max(999).default(0),
  active: z.boolean().default(true),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const parsed = categorySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const slug = slugify(input.slug || input.name);
  if (!slug) {
    return NextResponse.json({ ok: false, error: 'Slug inválido.' }, { status: 400 });
  }

  const { admin } = auth;
  const { data, error } = await admin
    .from('categories')
    .insert({
      name: input.name,
      slug,
      parent_id: input.parent_id || null,
      description: input.description || null,
      seo_title: input.seo_title || null,
      seo_description: input.seo_description || null,
      icon: input.icon || 'briefcase',
      field_schema: input.field_schema,
      theme_palette: input.theme_palette ?? {},
      sort_order: input.sort_order,
      active: input.active,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  revalidatePath('/');
  revalidatePath('/ache-aqui');
  revalidatePath(`/categoria/${slug}`);
  revalidatePath('/painel/anuncio');
  revalidatePath('/admin/categorias');

  return NextResponse.json({ ok: true, category: data }, { status: 201 });
}
