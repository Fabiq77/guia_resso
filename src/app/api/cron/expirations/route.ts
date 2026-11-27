import { NextResponse } from 'next/server';
import { sendRenewalReminderEmail } from '@/lib/email/resend';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const auth = request.headers.get('authorization');

  if (!cronSecret || auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();
  const inFiveDaysIso = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ressonantes.site').replace(/\/$/, '');

  // 1. Send 5-day renewal reminder for one-time plans
  const { data: expiringSubs } = await admin
    .from('subscriptions')
    .select('id, current_period_end, listing:listings(title, public_email), profile:profiles(auth_user_id)')
    .in('billing_mode', ['one_time_pix', 'one_time_card'])
    .eq('status', 'authorized')
    .is('reminder_5d_sent_at', null)
    .gte('current_period_end', nowIso)
    .lte('current_period_end', inFiveDaysIso);

  let remindersSent = 0;
  for (const sub of expiringSubs ?? []) {
    const lst = Array.isArray(sub.listing) ? sub.listing[0] : sub.listing;
    const prof = Array.isArray(sub.profile) ? sub.profile[0] : sub.profile;
    let to = lst?.public_email || '';
    if (!to && prof?.auth_user_id) {
      const { data: u } = await admin.auth.admin.getUserById(prof.auth_user_id);
      to = u.user?.email || '';
    }
    if (to && lst && sub.current_period_end) {
      const res = await sendRenewalReminderEmail({
        to,
        listingTitle: lst.title,
        expiresAtIso: sub.current_period_end,
        renewUrl: `${siteUrl}/painel/assinatura`,
      });
      if (res.sent) {
        await admin
          .from('subscriptions')
          .update({ reminder_5d_sent_at: nowIso })
          .eq('id', sub.id);
        remindersSent++;
      }
    }
  }

  // 2. Expire overdue non-courtesy published listings
  const { data: expiredListings } = await admin
    .from('listings')
    .update({ status: 'expired' })
    .eq('status', 'published')
    .eq('is_courtesy', false)
    .lt('expires_at', nowIso)
    .select('id');

  return NextResponse.json({
    ok: true,
    reminders_sent: remindersSent,
    expired_listings: expiredListings?.length ?? 0,
  });
}
