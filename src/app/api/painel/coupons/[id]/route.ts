import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Plan, PlanEntitlements } from '@/types/database';

const couponSchema = z.object({
  title: z.string().trim().min(3).max(120),
  code: z.string().trim().max(40).optional().nullable(),
  discount_label: z.string().trim().max(60).optional().nullable(),
  description: z.string().trim().max(300).optional().nullable(),
  external_url: z.string().trim().url('URL inválida').or(z.literal('')).optional().nullable(),
  expires_at: z.string().trim().optional().nullable(),
  active: z.boolean().default(true),
});

async function getOwnedCoupon(userId: string, couponId: string) {
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('auth_user_id', userId)
    .maybeSingle();
  if (!profile) return null;

  const { data: coupon } = await admin
    .from('coupons')
    .select('*, listing:listings(id, slug, profile_id, entitlement_overrides, plan:plans(entitlements))')
    .eq('id', couponId)
    .maybeSingle();

  const lst = coupon
    ? Array.isArray(coupon.listing)
      ? coupon.listing[0]
      : coupon.listing
    : null;
  if (!coupon || !lst || lst.profile_id !== profile.id) return null;

  const planObj = Array.isArray(lst.plan) ? lst.plan[0] : lst.plan;
  const ent = resolveListingEntitlements(
    planObj as Pick<Plan, 'entitlements'> | null,
    lst.entitlement_overrides as Partial<PlanEntitlements> | null
  );
  return { admin, coupon, listing: lst, entitlements: ent };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const ctx = await getOwnedCoupon(user.id, id);
  if (!ctx) return NextResponse.json({ ok: false, error: 'Cupom não encontrado.' }, { status: 404 });
  if (!ctx.entitlements.allow_coupons) {
    return NextResponse.json(
      { ok: false, error: 'Seu plano não permite gerenciar cupons.' },
      { status: 403 }
    );
  }

  const parsed = couponSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const expiresAtIso = input.expires_at
    ? new Date(`${input.expires_at.slice(0, 10)}T23:59:59-03:00`).toISOString()
    : null;

  const { data, error } = await ctx.admin
    .from('coupons')
    .update({
      title: input.title,
      code: input.code || null,
      discount_label: input.discount_label || null,
      description: input.description || null,
      external_url: input.external_url || null,
      expires_at: expiresAtIso,
      active: input.active,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });

  revalidatePath('/cupons');
  revalidatePath(`/profissional/${ctx.listing.slug}`);
  revalidatePath('/painel/cupons');
  return NextResponse.json({ ok: true, coupon: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const ctx = await getOwnedCoupon(user.id, id);
  if (!ctx) return NextResponse.json({ ok: false, error: 'Cupom não encontrado.' }, { status: 404 });

  const { error } = await ctx.admin.from('coupons').delete().eq('id', id);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  revalidatePath('/cupons');
  revalidatePath(`/profissional/${ctx.listing.slug}`);
  revalidatePath('/painel/cupons');
  return NextResponse.json({ ok: true });
}
