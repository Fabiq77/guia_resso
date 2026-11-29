import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Plan, PlanEntitlements } from '@/types/database';

const daySchema = z.object({
  enabled: z.boolean(),
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
  break_start: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal('')),
  break_end: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal('')),
});

const settingsSchema = z.object({
  enabled: z.boolean(),
  mode: z.enum(['native', 'external_link']),
  external_url: z.string().trim().url('URL externa inválida').or(z.literal('')).optional().nullable(),
  slot_duration_minutes: z.number().int().min(15).max(240),
  buffer_minutes: z.number().int().min(0).max(120),
  min_notice_hours: z.number().int().min(0).max(168),
  max_advance_days: z.number().int().min(1).max(180),
  timezone: z.string().trim().min(3).max(60).default('America/Sao_Paulo'),
  weekly_availability: z
    .object({
      mon: daySchema.optional(),
      tue: daySchema.optional(),
      wed: daySchema.optional(),
      thu: daySchema.optional(),
      fri: daySchema.optional(),
      sat: daySchema.optional(),
      sun: daySchema.optional(),
    })
    .default({}),
  blocked_dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).max(120).default([]),
  services: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(100),
        duration_minutes: z.number().int().min(15).max(240).optional(),
        price: z.string().trim().max(40).optional(),
        mode: z.enum(['presencial', 'online', 'ambos']).optional(),
      })
    )
    .max(20)
    .default([]),
  confirmation_mode: z.enum(['manual', 'auto']).default('manual'),
  instructions: z.string().trim().max(1500).optional().nullable(),
});

async function getOwnedContext(userId: string) {
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('auth_user_id', userId)
    .maybeSingle();
  if (!profile) return null;

  const { data: listing } = await admin
    .from('listings')
    .select('id, slug, entitlement_overrides, plan:plans(entitlements)')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!listing) return null;

  const planObj = Array.isArray(listing.plan) ? listing.plan[0] : listing.plan;
  const entitlements = resolveListingEntitlements(
    planObj as Pick<Plan, 'entitlements'> | null,
    listing.entitlement_overrides as Partial<PlanEntitlements> | null
  );
  return { admin, listing, entitlements };
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const ctx = await getOwnedContext(user.id);
  if (!ctx) return NextResponse.json({ ok: false, error: 'Anúncio não encontrado.' }, { status: 404 });

  const { data } = await ctx.admin
    .from('booking_settings')
    .select('*')
    .eq('listing_id', ctx.listing.id)
    .maybeSingle();

  return NextResponse.json({ ok: true, settings: data ?? null });
}

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const ctx = await getOwnedContext(user.id);
  if (!ctx) return NextResponse.json({ ok: false, error: 'Anúncio não encontrado.' }, { status: 404 });

  if (!ctx.entitlements.allow_booking) {
    return NextResponse.json(
      { ok: false, error: 'Seu plano atual não inclui Agendamento Online.' },
      { status: 403 }
    );
  }

  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Configuração inválida.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (input.mode === 'external_link' && !input.external_url) {
    return NextResponse.json(
      { ok: false, error: 'Informe a URL externa da sua agenda.' },
      { status: 400 }
    );
  }

  const { data, error } = await ctx.admin
    .from('booking_settings')
    .upsert(
      {
        listing_id: ctx.listing.id,
        enabled: input.enabled,
        mode: input.mode,
        external_url: input.external_url || null,
        slot_duration_minutes: input.slot_duration_minutes,
        buffer_minutes: input.buffer_minutes,
        min_notice_hours: input.min_notice_hours,
        max_advance_days: input.max_advance_days,
        timezone: input.timezone,
        weekly_availability: input.weekly_availability,
        blocked_dates: input.blocked_dates,
        services: input.services,
        confirmation_mode: input.confirmation_mode,
        instructions: input.instructions || null,
      },
      { onConflict: 'listing_id' }
    )
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  revalidatePath(`/profissional/${ctx.listing.slug}`);
  revalidatePath('/painel/agendamento');
  return NextResponse.json({ ok: true, settings: data });
}
