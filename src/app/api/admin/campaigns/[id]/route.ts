import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/admin';

const updateCampaignSchema = z
  .object({
    listing_id: z.string().uuid().optional(),
    placement: z.enum(['home_top', 'category_banner', 'search_top']).optional(),
    priority: z.number().int().min(0).max(1000).optional(),
    starts_at: z.string().optional(),
    ends_at: z.string().optional(),
    active: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.starts_at && data.ends_at) {
        const start = new Date(data.starts_at).getTime();
        const end = new Date(data.ends_at).getTime();
        return !Number.isNaN(start) && !Number.isNaN(end) && end > start;
      }
      return true;
    },
    { message: 'A data final deve ser posterior à data inicial.' }
  );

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

  const parsed = updateCampaignSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const payload: Record<string, unknown> = {};
  if (input.listing_id !== undefined) payload.listing_id = input.listing_id;
  if (input.placement !== undefined) payload.placement = input.placement;
  if (input.priority !== undefined) payload.priority = input.priority;
  if (input.starts_at !== undefined) payload.starts_at = new Date(input.starts_at).toISOString();
  if (input.ends_at !== undefined) payload.ends_at = new Date(input.ends_at).toISOString();
  if (input.active !== undefined) payload.active = input.active;

  const { admin } = auth;
  const { data, error } = await admin
    .from('featured_campaigns')
    .update(payload)
    .eq('id', id)
    .select('*, listing:listings(category:categories(slug))')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? 'Campanha não encontrada.' },
      { status: 400 }
    );
  }

  const lst = Array.isArray(data.listing) ? data.listing[0] : data.listing;
  const cat = lst ? (Array.isArray(lst.category) ? lst.category[0] : lst.category) : null;

  revalidatePath('/');
  revalidatePath('/ache-aqui');
  if (cat?.slug) revalidatePath(`/categoria/${cat.slug}`);
  revalidatePath('/admin/campanhas');

  return NextResponse.json({ ok: true, campaign: data });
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
  const { error } = await admin.from('featured_campaigns').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  revalidatePath('/');
  revalidatePath('/ache-aqui');
  revalidatePath('/admin/campanhas');
  return NextResponse.json({ ok: true });
}
