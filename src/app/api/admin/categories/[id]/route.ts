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
    .min(1)
    .max(50)
    .regex(/^[a-z0-9_]+$/, 'Chave deve usar apenas letras minúsculas, números e _'),
  label: z.string().trim().min(1).max(80),
  type: z.enum(['text', 'url', 'boolean', 'select']),
  placeholder: z.string().trim().max(120).optional(),
  required: z.boolean().optional(),
  options: z.array(z.string().trim().min(1).max(80)).optional(),
});

const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80),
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

  const parsed = updateCategorySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (input.parent_id === id) {
    return NextResponse.json(
      { ok: false, error: 'Uma categoria não pode ser subcategoria de si mesma.' },
      { status: 400 }
    );
  }

  const slug = slugify(input.slug || input.name);
  const { admin } = auth;
  const { data, error } = await admin
    .from('categories')
    .update({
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
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? 'Categoria não encontrada.' },
      { status: 400 }
    );
  }

  revalidatePath('/');
  revalidatePath('/ache-aqui');
  revalidatePath(`/categoria/${slug}`);
  revalidatePath('/painel/anuncio');
  revalidatePath('/admin/categorias');

  return NextResponse.json({ ok: true, category: data });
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
  const { count } = await admin
    .from('listings')
    .select('id', { count: 'exact', head: true })
    .eq('category_id', id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `Existem ${count} anúncios vinculados a esta categoria. Desative-a ou reatribua os anúncios antes de excluir.`,
      },
      { status: 409 }
    );
  }

  const { error } = await admin.from('categories').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  revalidatePath('/');
  revalidatePath('/ache-aqui');
  revalidatePath('/admin/categorias');
  return NextResponse.json({ ok: true });
}
