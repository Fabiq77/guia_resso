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
  ]),
  referrer_path: z.string().max(300).optional().nullable(),
});

export async function POST(request: Request) {
  try {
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
