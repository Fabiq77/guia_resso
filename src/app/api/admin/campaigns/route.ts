import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/admin';

const campaignSchema = z
  .object({
    listing_id: z.string().uuid('Selecione um anúncio válido'),
    placement: z.enum(['home_top', 'category_banner', 'search_top']),
    priority: z.number().int().min(0).max(1000).default(10),
    starts_at: z.string().min(1, 'Data inicial obrigatória'),
    ends_at: z.string().min(1, 'Data final obrigatória'),
    active: z.boolean().default(true),
  })
  .refine(
    (data) => {
      const start = new Date(data.starts_at).getTime();
      const end = new Date(data.ends_at).getTime();
      return !Number.isNaN(start) && !Number.isNaN(end) && end > start;
    },
    { message: 'A data final da campanha deve ser posterior à data inicial.' }
  );

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const parsed = campaignSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const { admin } = auth;

  const { data: listing } = await admin
    .from('listings')
    .select('id, status, category:categories(slug)')
    .eq('id', input.listing_id)
    .maybeSingle();

  if (!listing || listing.status !== 'published') {
    return NextResponse.json(
      { ok: false, error: 'A campanha precisa apontar para um anúncio publicado.' },
      { status: 400 }
    );
  }

  const { data, error } = await admin
    .from('featured_campaigns')
    .insert({
      listing_id: input.listing_id,
      placement: input.placement,
      priority: input.priority,
      starts_at: new Date(input.starts_at).toISOString(),
      ends_at: new Date(input.ends_at).toISOString(),
      active: input.active,
    })
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }

  const catObj = Array.isArray(listing.category) ? listing.category[0] : listing.category;
  revalidatePath('/');
  revalidatePath('/ache-aqui');
  if (catObj?.slug) revalidatePath(`/categoria/${catObj.slug}`);
  revalidatePath('/admin/campanhas');

  return NextResponse.json({ ok: true, campaign: data }, { status: 201 });
}
