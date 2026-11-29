import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';

const eventSchema = z.object({
  listing_id: z.string().uuid(),
  campaign_id: z.string().uuid().optional().nullable(),
  event_type: z.enum([
    'listing_view',
    'whatsapp_click',
    'phone_click',
    'website_click',
    'instagram_click',
    'coupon_click',
    'ad_impression',
    'ad_click',
    'booking_click',
    'booking_created',
    'lead_submit',
  ]),
  referrer_path: z.string().max(300).optional().nullable(),
});

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_HITS = 120;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 2000) {
    for (const [key, val] of rateBuckets.entries()) {
      if (val.resetAt <= now) rateBuckets.delete(key);
    }
  }
  const current = rateBuckets.get(ip);
  if (!current || current.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  if (current.count >= RATE_MAX_HITS) {
    return true;
  }
  current.count += 1;
  return false;
}

export async function POST(request: Request) {
  try {
    const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const realIp = request.headers.get('x-real-ip')?.trim();
    const clientIp = forwarded || realIp || 'unknown';

    if (isRateLimited(clientIp)) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const body = await request.json();
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const admin = createAdminClient();
    const { error } = await admin.from('analytics_events').insert({
      listing_id: parsed.data.listing_id,
      campaign_id: parsed.data.campaign_id ?? null,
      event_type: parsed.data.event_type,
      referrer_path: parsed.data.referrer_path ?? null,
    });

    if (error) {
      return NextResponse.json({ ok: false }, { status: 500 });
    }

    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
