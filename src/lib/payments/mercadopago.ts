import 'server-only';
import crypto from 'crypto';

const MP_API_BASE = 'https://api.mercadopago.com';

function getAccessToken(): string {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token || token.includes('xxxx')) {
    throw new Error('MERCADOPAGO_NOT_CONFIGURED');
  }
  return token;
}

export function isMercadoPagoConfigured(): boolean {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN ?? '';
  return Boolean(token) && !token.includes('xxxx');
}

export async function createRecurringPreapproval(params: {
  reason: string;
  externalReference: string;
  payerEmail: string;
  amountCents: number;
  backUrl: string;
}) {
  const token = getAccessToken();
  const res = await fetch(`${MP_API_BASE}/preapproval`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      reason: params.reason,
      external_reference: params.externalReference,
      payer_email: params.payerEmail,
      auto_recurring: {
        frequency: 1,
        frequency_type: 'months',
        transaction_amount: Number((params.amountCents / 100).toFixed(2)),
        currency_id: 'BRL',
      },
      back_url: params.backUrl,
      status: 'pending',
    }),
  });

  const data = (await res.json()) as {
    id?: string;
    init_point?: string;
    message?: string;
  };
  if (!res.ok || !data.id || !data.init_point) {
    throw new Error(data.message || `MERCADOPAGO_PREAPPROVAL_ERROR_${res.status}`);
  }
  return { id: data.id, checkoutUrl: data.init_point };
}

export async function createOneTimeCheckoutPreference(params: {
  title: string;
  externalReference: string;
  payerEmail: string;
  amountCents: number;
  successUrl: string;
  pendingUrl: string;
  failureUrl: string;
  notificationUrl: string;
}) {
  const token = getAccessToken();
  const res = await fetch(`${MP_API_BASE}/checkout/preferences`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: [
        {
          title: params.title,
          quantity: 1,
          currency_id: 'BRL',
          unit_price: Number((params.amountCents / 100).toFixed(2)),
        },
      ],
      payer: { email: params.payerEmail },
      external_reference: params.externalReference,
      back_urls: {
        success: params.successUrl,
        pending: params.pendingUrl,
        failure: params.failureUrl,
      },
      auto_return: 'approved',
      notification_url: params.notificationUrl,
    }),
  });

  const data = (await res.json()) as {
    id?: string;
    init_point?: string;
    message?: string;
  };
  if (!res.ok || !data.id || !data.init_point) {
    throw new Error(data.message || `MERCADOPAGO_PREFERENCE_ERROR_${res.status}`);
  }
  return { id: data.id, checkoutUrl: data.init_point };
}

export async function fetchMercadoPagoPayment(paymentId: string) {
  const token = getAccessToken();
  const res = await fetch(`${MP_API_BASE}/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`MP_PAYMENT_FETCH_${res.status}`);
  }
  return (await res.json()) as {
    id: number;
    status: string;
    external_reference?: string;
    transaction_amount?: number;
  };
}

export async function fetchMercadoPagoPreapproval(preapprovalId: string) {
  const token = getAccessToken();
  const res = await fetch(`${MP_API_BASE}/preapproval/${encodeURIComponent(preapprovalId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`MP_PREAPPROVAL_FETCH_${res.status}`);
  }
  return (await res.json()) as {
    id: string;
    status: string;
    external_reference?: string;
  };
}

export function verifyMercadoPagoSignature(params: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string;
}): boolean {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret || secret.includes('your-webhook') || !params.xSignature || !params.xRequestId) {
    return false;
  }

  let ts = '';
  let v1 = '';
  for (const part of params.xSignature.split(',')) {
    const [k, v] = part.split('=', 2).map((s) => s.trim());
    if (k === 'ts') ts = v;
    if (k === 'v1') v1 = v;
  }
  if (!ts || !v1) return false;

  const manifest = `id:${params.dataId};request-id:${params.xRequestId};ts:${ts};`;
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex');

  const a = Buffer.from(v1, 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}
