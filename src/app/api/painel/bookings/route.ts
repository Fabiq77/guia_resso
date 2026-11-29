import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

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
  if (!profile) return NextResponse.json({ ok: true, bookings: [] });

  const { data: listing } = await admin
    .from('listings')
    .select('id')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!listing) return NextResponse.json({ ok: true, bookings: [] });

  const { data } = await admin
    .from('bookings')
    .select('*')
    .eq('listing_id', listing.id)
    .order('starts_at', { ascending: false });

  return NextResponse.json({ ok: true, bookings: data ?? [] });
}
