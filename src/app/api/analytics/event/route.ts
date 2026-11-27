import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/data/repository';
import { createAdminClient } from '@/lib/supabase/admin';

const eventSchema = z.object({
  listing_id: z.string().min(1).max(120),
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

    const uuidCheck = z.string().uuid().safeParse(parsed.data.listing_id);
    if (isSupabaseConfigured() && uuidCheck.success) {
      const admin = createAdminClient();
      await admin.from('analytics_events').insert({
        listing_id: uuidCheck.data,
        campaign_id: parsed.data.campaign_id ?? null,
        event_type: parsed.data.event_type,
        referrer_path: parsed.data.referrer_path ?? null,
      });
    }

    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
