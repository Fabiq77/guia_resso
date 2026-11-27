import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { sendListingPublishedEmail } from '@/lib/email/resend';
import {
  fetchMercadoPagoPayment,
  fetchMercadoPagoPreapproval,
  verifyMercadoPagoSignature,
} from '@/lib/payments/mercadopago';
import { createAdminClient } from '@/lib/supabase/admin';

function parseSubscriptionReference(ref: string | undefined): {
  subId: string | null;
  days: number;
} {
  if (!ref || !ref.startsWith('sub:')) return { subId: null, days: 30 };
  const parts = ref.split(':');
  return {
    subId: parts[1] ?? null,
    days: Number(parts[2]) > 0 ? Number(parts[2]) : 30,
  };
}

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const body = (await request.json().catch(() => ({}))) as {
      id?: string | number;
      type?: string;
      action?: string;
      data?: { id?: string | number };
    };

    const dataId = String(url.searchParams.get('data.id') || body?.data?.id || '');
    const eventType = String(url.searchParams.get('type') || body?.type || body?.action || 'unknown');

    if (!dataId) {
      return NextResponse.json({ ok: false, error: 'Missing data.id' }, { status: 400 });
    }

    const signatureOk = verifyMercadoPagoSignature({
      xSignature: request.headers.get('x-signature'),
      xRequestId: request.headers.get('x-request-id'),
      dataId,
    });
    if (!signatureOk) {
      return NextResponse.json({ ok: false, error: 'Invalid webhook signature' }, { status: 401 });
    }

    const admin = createAdminClient();
    const providerEventId = `${eventType}:${dataId}`;
    const { error: dupErr } = await admin.from('payment_events').insert({
      provider: 'mercadopago',
      provider_event_id: providerEventId,
      event_type: eventType,
      payload: body as Record<string, unknown>,
    });

    if (dupErr) {
      if (dupErr.code === '23505') {
        return NextResponse.json({ ok: true, duplicate: true });
      }
      return NextResponse.json({ ok: false, error: dupErr.message }, { status: 500 });
    }

    let externalRef: string | undefined;
    let approved = false;
    let pausedOrCancelled = false;

    if (eventType.includes('preapproval') || eventType.includes('subscription')) {
      const pre = await fetchMercadoPagoPreapproval(dataId);
      externalRef = pre.external_reference;
      approved = pre.status === 'authorized';
      pausedOrCancelled = pre.status === 'paused' || pre.status === 'cancelled';
    } else {
      const pay = await fetchMercadoPagoPayment(dataId);
      externalRef = pay.external_reference;
      approved = pay.status === 'approved';
      pausedOrCancelled = pay.status === 'refunded' || pay.status === 'charged_back';
    }

    const { subId, days } = parseSubscriptionReference(externalRef);
    if (!subId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const { data: sub } = await admin
      .from('subscriptions')
      .select('id, listing_id, plan_id, profile_id')
      .eq('id', subId)
      .maybeSingle();

    if (!sub) {
      return NextResponse.json({ ok: true, missing_subscription: true });
    }

    const now = new Date();
    const periodEnd = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();

    if (approved) {
      await admin
        .from('subscriptions')
        .update({
          status: 'authorized',
          current_period_start: now.toISOString(),
          current_period_end: periodEnd,
        })
        .eq('id', sub.id);

      const { data: lst } = await admin
        .from('listings')
        .update({
          status: 'published',
          plan_id: sub.plan_id,
          published_at: now.toISOString(),
          expires_at: periodEnd,
        })
        .eq('id', sub.listing_id)
        .select('slug, title, public_email, profile:profiles(auth_user_id)')
        .single();

      if (lst) {
        revalidatePath('/');
        revalidatePath('/ache-aqui');
        revalidatePath(`/profissional/${lst.slug}`);

        const prof = Array.isArray(lst.profile) ? lst.profile[0] : lst.profile;
        let emailTo = lst.public_email || '';
        if (!emailTo && prof?.auth_user_id) {
          const { data: u } = await admin.auth.admin.getUserById(prof.auth_user_id);
          emailTo = u.user?.email || '';
        }
        if (emailTo) {
          const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || url.origin).replace(/\/$/, '');
          await sendListingPublishedEmail({
            to: emailTo,
            listingTitle: lst.title,
            publicUrl: `${siteUrl}/profissional/${lst.slug}`,
          });
        }
      }
    } else if (pausedOrCancelled) {
      await admin.from('subscriptions').update({ status: 'cancelled' }).eq('id', sub.id);
      await admin.from('listings').update({ status: 'paused' }).eq('id', sub.listing_id);
      revalidatePath('/');
      revalidatePath('/ache-aqui');
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Webhook error' },
      { status: 500 }
    );
  }
}
