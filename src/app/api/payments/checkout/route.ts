import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  createOneTimeCheckoutPreference,
  createRecurringPreapproval,
  isMercadoPagoConfigured,
} from '@/lib/payments/mercadopago';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { BillingMode, Plan } from '@/types/database';

const checkoutSchema = z.object({
  listing_id: z.string().uuid(),
  plan_id: z.string().uuid(),
  billing_option: z.enum(['recurring_monthly', 'one_time_30', 'one_time_90', 'one_time_365']),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user || !user.email) {
      return NextResponse.json({ ok: false, error: 'Não autenticado.' }, { status: 401 });
    }

    if (!isMercadoPagoConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'MERCADOPAGO_ACCESS_TOKEN não configurado no servidor. Adicione a chave do Mercado Pago para gerar pagamentos reais.',
        },
        { status: 503 }
      );
    }

    const raw = await request.json();
    const parsed = checkoutSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Parâmetros inválidos.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('id')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json({ ok: false, error: 'Perfil não encontrado.' }, { status: 403 });
    }

    const [{ data: listing }, { data: plan }] = await Promise.all([
      admin
        .from('listings')
        .select('id, title, status, profile_id')
        .eq('id', parsed.data.listing_id)
        .maybeSingle(),
      admin
        .from('plans')
        .select('*')
        .eq('id', parsed.data.plan_id)
        .eq('active', true)
        .maybeSingle(),
    ]);

    if (!listing || listing.profile_id !== profile.id) {
      return NextResponse.json({ ok: false, error: 'Anúncio não encontrado.' }, { status: 404 });
    }
    if (!plan) {
      return NextResponse.json({ ok: false, error: 'Plano indisponível.' }, { status: 404 });
    }

    if (!['approved_awaiting_payment', 'expired', 'published'].includes(listing.status)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Este anúncio precisa passar pela aprovação da curadoria antes de iniciar o pagamento.',
        },
        { status: 409 }
      );
    }

    const typedPlan = plan as Plan;
    let billingMode: BillingMode = 'one_time_pix';
    let amountCents = typedPlan.price_monthly_cents;
    let periodDays = 30;

    if (parsed.data.billing_option === 'recurring_monthly') {
      billingMode = 'recurring_preapproval';
      amountCents = typedPlan.price_monthly_cents;
    } else if (parsed.data.billing_option === 'one_time_90') {
      billingMode = 'one_time_pix';
      amountCents = typedPlan.price_quarterly_cents ?? typedPlan.price_monthly_cents * 3;
      periodDays = 90;
    } else if (parsed.data.billing_option === 'one_time_365') {
      billingMode = 'one_time_pix';
      amountCents = typedPlan.price_yearly_cents ?? typedPlan.price_monthly_cents * 10;
      periodDays = 365;
    }

    const { data: sub, error: subErr } = await admin
      .from('subscriptions')
      .insert({
        listing_id: listing.id,
        profile_id: profile.id,
        plan_id: typedPlan.id,
        billing_mode: billingMode,
        status: 'pending',
        amount_cents: amountCents,
      })
      .select('id')
      .single();

    if (subErr || !sub) {
      return NextResponse.json(
        { ok: false, error: 'Erro ao iniciar assinatura no banco.' },
        { status: 500 }
      );
    }

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
    const externalReference = `sub:${sub.id}:${periodDays}`;

    const mpResult =
      billingMode === 'recurring_preapproval'
        ? await createRecurringPreapproval({
            reason: `Guia Ressonantes · Plano ${typedPlan.name} (${listing.title})`,
            externalReference,
            payerEmail: user.email,
            amountCents,
            backUrl: `${siteUrl}/painel/assinatura?retorno=mercadopago`,
          })
        : await createOneTimeCheckoutPreference({
            title: `Guia Ressonantes · ${typedPlan.name} (${periodDays} dias)`,
            externalReference,
            payerEmail: user.email,
            amountCents,
            successUrl: `${siteUrl}/painel/assinatura?status=success`,
            pendingUrl: `${siteUrl}/painel/assinatura?status=pending`,
            failureUrl: `${siteUrl}/painel/assinatura?status=failure`,
            notificationUrl: `${siteUrl}/api/webhooks/mercadopago`,
          });

    await admin
      .from('subscriptions')
      .update({ mp_external_id: mpResult.id })
      .eq('id', sub.id);

    return NextResponse.json({
      ok: true,
      checkout_url: mpResult.checkoutUrl,
      subscription_id: sub.id,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Erro no checkout.' },
      { status: 500 }
    );
  }
}
