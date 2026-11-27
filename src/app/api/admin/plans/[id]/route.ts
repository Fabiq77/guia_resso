import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/admin';
import { slugify } from '@/lib/utils';

const entitlementsSchema = z.object({
  max_photos: z.number().int().min(1).max(50),
  allow_video: z.boolean(),
  max_videos: z.number().int().min(0).max(20),
  allow_coupons: z.boolean(),
  max_coupons: z.number().int().min(0).max(20),
  allow_reviews: z.boolean(),
  verified_badge: z.enum(['standard', 'verified', 'premium']),
  search_boost: z.number().int().min(0).max(200),
  allow_ads: z.boolean(),
  analytics_level: z.enum(['basic', 'full']),
});

const planSchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(300).optional().nullable(),
  price_monthly_cents: z.number().int().min(0).max(10_000_000),
  price_quarterly_cents: z.number().int().min(0).max(10_000_000).optional().nullable(),
  price_yearly_cents: z.number().int().min(0).max(50_000_000).optional().nullable(),
  mp_preapproval_plan_id: z.string().trim().max(120).optional().nullable(),
  entitlements: entitlementsSchema,
  highlighted: z.boolean().default(false),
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

  const parsed = planSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const slug = slugify(input.slug || input.name);
  const { admin } = auth;
  const { data, error } = await admin
    .from('plans')
    .update({
      name: input.name,
      slug,
      description: input.description || null,
      price_monthly_cents: input.price_monthly_cents,
      price_quarterly_cents: input.price_quarterly_cents ?? null,
      price_yearly_cents: input.price_yearly_cents ?? null,
      mp_preapproval_plan_id: input.mp_preapproval_plan_id || null,
      entitlements: input.entitlements,
      highlighted: input.highlighted,
      sort_order: input.sort_order,
      active: input.active,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? 'Plano não encontrado.' },
      { status: 400 }
    );
  }

  revalidatePath('/quero-ser-anunciante');
  revalidatePath('/painel/assinatura');
  revalidatePath('/ache-aqui');
  revalidatePath('/admin/planos');

  return NextResponse.json({ ok: true, plan: data });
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
    .eq('plan_id', id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        ok: false,
        error: `Existem ${count} anúncios usando este plano. Desative-o em vez de excluir.`,
      },
      { status: 409 }
    );
  }

  const { error } = await admin.from('plans').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  revalidatePath('/quero-ser-anunciante');
  revalidatePath('/admin/planos');
  return NextResponse.json({ ok: true });
}
