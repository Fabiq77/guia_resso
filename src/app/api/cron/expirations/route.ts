import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { resolveListingOwnerEmail } from '@/lib/auth/admin';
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
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ressonantes.site').replace(
    /\/$/,
    ''
  );

  // 1. Send 5-day renewal reminder for one-time or courtesy subscriptions expiring soon
  const { data: expiringSubs } = await admin
    .from('subscriptions')
    .select('id, current_period_end, listing:listings(title, public_email, profile_id)')
    .in('billing_mode', ['one_time_pix', 'one_time_card', 'courtesy'])
    .eq('status', 'authorized')
    .is('reminder_5d_sent_at', null)
    .gte('current_period_end', nowIso)
    .lte('current_period_end', inFiveDaysIso);

  let remindersSent = 0;
  for (const sub of expiringSubs ?? []) {
    const lst = Array.isArray(sub.listing) ? sub.listing[0] : sub.listing;
    if (!lst || !sub.current_period_end) continue;

    const to = await resolveListingOwnerEmail(admin, lst.profile_id, lst.public_email);
    if (to) {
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
  const { data: expiredPaid } = await admin
    .from('listings')
    .update({ status: 'expired' })
    .eq('status', 'published')
    .eq('is_courtesy', false)
    .lt('expires_at', nowIso)
    .select('id, slug');

  // 3. Expire overdue courtesy listings with courtesy_until defined
  const { data: expiredCourtesy } = await admin
    .from('listings')
    .update({ status: 'expired' })
    .eq('status', 'published')
    .eq('is_courtesy', true)
    .not('courtesy_until', 'is', null)
    .lt('courtesy_until', nowIso)
    .select('id, slug');

  // 4. Mark overdue authorized subscriptions as expired
  const { data: expiredSubs } = await admin
    .from('subscriptions')
    .update({ status: 'expired' })
    .eq('status', 'authorized')
    .not('current_period_end', 'is', null)
    .lt('current_period_end', nowIso)
    .select('id');

  const changedListings = [...(expiredPaid ?? []), ...(expiredCourtesy ?? [])];
  if (changedListings.length > 0) {
    revalidatePath('/');
    revalidatePath('/ache-aqui');
    for (const item of changedListings) {
      revalidatePath(`/profissional/${item.slug}`);
    }
  }

  return NextResponse.json({
    ok: true,
    reminders_sent: remindersSent,
    expired_listings: changedListings.length,
    expired_subscriptions: expiredSubs?.length ?? 0,
  });
}
