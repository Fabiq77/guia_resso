import { NextResponse } from 'next/server';
import { z } from 'zod';
import { computeAvailableSlotsForDate } from '@/lib/bookings/slots';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { createAdminClient } from '@/lib/supabase/admin';
import type { BookingSettings, Plan, PlanEntitlements } from '@/types/database';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const listingId = searchParams.get('listing_id') ?? '';
  const dateYmd = searchParams.get('date') ?? '';

  if (
    !z.string().uuid().safeParse(listingId).success ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateYmd)
  ) {
    return NextResponse.json(
      { ok: false, error: 'Parâmetros listing_id ou date inválidos.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const [{ data: listing }, { data: settings }] = await Promise.all([
    admin
      .from('listings')
      .select('id, status, entitlement_overrides, plan:plans(entitlements)')
      .eq('id', listingId)
      .maybeSingle(),
    admin.from('booking_settings').select('*').eq('listing_id', listingId).maybeSingle(),
  ]);

  if (!listing || listing.status !== 'published' || !settings || !settings.enabled) {
    return NextResponse.json({ ok: true, slots: [] });
  }

  const planObj = Array.isArray(listing.plan) ? listing.plan[0] : listing.plan;
  const ent = resolveListingEntitlements(
    planObj as Pick<Plan, 'entitlements'> | null,
    listing.entitlement_overrides as Partial<PlanEntitlements> | null
  );

  if (!ent.allow_booking) {
    return NextResponse.json({ ok: true, slots: [] });
  }

  const dayStart = new Date(`${dateYmd}T00:00:00Z`);
  dayStart.setUTCDate(dayStart.getUTCDate() - 1);
  const dayEnd = new Date(`${dateYmd}T23:59:59Z`);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

  const { data: busy } = await admin
    .from('bookings')
    .select('starts_at, ends_at')
    .eq('listing_id', listingId)
    .in('status', ['pending', 'confirmed'])
    .gte('starts_at', dayStart.toISOString())
    .lte('starts_at', dayEnd.toISOString());

  const slots = computeAvailableSlotsForDate({
    dateYmd,
    settings: settings as BookingSettings,
    existingBookings: busy ?? [],
  });

  return NextResponse.json({ ok: true, slots });
}
