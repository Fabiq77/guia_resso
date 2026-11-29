import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Plan, PlanEntitlements } from '@/types/database';

const couponSchema = z.object({
  title: z.string().trim().min(3, 'Título obrigatório').max(120),
  code: z.string().trim().max(40).optional().nullable(),
  discount_label: z.string().trim().max(60).optional().nullable(),
  description: z.string().trim().max(300).optional().nullable(),
  external_url: z.string().trim().url('URL inválida').or(z.literal('')).optional().nullable(),
  expires_at: z.string().trim().optional().nullable(),
  active: z.boolean().default(true),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('auth_user_id', user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ ok: true, coupons: [] });

  const { data: listing } = await admin
    .from('listings')
    .select('id')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!listing) return NextResponse.json({ ok: true, coupons: [] });

  const { data } = await admin
    .from('coupons')
    .select('*')
    .eq('listing_id', listing.id)
    .order('created_at', { ascending: false });

  return NextResponse.json({ ok: true, coupons: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const parsed = couponSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('auth_user_id', user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ ok: false }, { status: 403 });

  const { data: listing } = await admin
    .from('listings')
    .select('id, slug, entitlement_overrides, plan:plans(entitlements)')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!listing) return NextResponse.json({ ok: false, error: 'Anúncio não encontrado.' }, { status: 404 });

  const planObj = Array.isArray(listing.plan) ? listing.plan[0] : listing.plan;
  const ent = resolveListingEntitlements(
    planObj as Pick<Plan, 'entitlements'> | null,
    listing.entitlement_overrides as Partial<PlanEntitlements> | null
  );

  if (!ent.allow_coupons || ent.max_coupons <= 0) {
    return NextResponse.json(
      { ok: false, error: 'Seu plano atual não permite publicar cupons.' },
      { status: 403 }
    );
  }

  const { count } = await admin
    .from('coupons')
    .select('id', { count: 'exact', head: true })
    .eq('listing_id', listing.id);

  if ((count ?? 0) >= ent.max_coupons) {
    return NextResponse.json(
      { ok: false, error: `Seu plano permite no máximo ${ent.max_coupons} cupons.` },
      { status: 403 }
    );
  }

  const input = parsed.data;
  const expiresAtIso = input.expires_at
    ? new Date(`${input.expires_at.slice(0, 10)}T23:59:59-03:00`).toISOString()
    : null;

  const { data, error } = await admin
    .from('coupons')
    .insert({
      listing_id: listing.id,
      title: input.title,
      code: input.code || null,
      discount_label: input.discount_label || null,
      description: input.description || null,
      external_url: input.external_url || null,
      expires_at: expiresAtIso,
      active: input.active,
    })
    .select('*')
    .single();

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });

  revalidatePath('/cupons');
  revalidatePath(`/profissional/${listing.slug}`);
  revalidatePath('/painel/cupons');
  return NextResponse.json({ ok: true, coupon: data }, { status: 201 });
}
