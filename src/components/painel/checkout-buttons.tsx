'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { formatCurrencyBRL } from '@/lib/utils';
import type { ListingStatus, Plan } from '@/types/database';

interface CheckoutButtonsProps {
  listingId: string;
  listingStatus: ListingStatus;
  plans: Plan[];
  currentPlanId: string | null;
}

export function CheckoutButtons({
  listingId,
  listingStatus,
  plans,
  currentPlanId,
}: CheckoutButtonsProps) {
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState('');

  const canPay = ['approved_awaiting_payment', 'expired', 'published'].includes(listingStatus);

  async function startCheckout(
    planId: string,
    billingOption: 'recurring_monthly' | 'one_time_30' | 'one_time_90' | 'one_time_365'
  ) {
    setLoadingKey(`${planId}:${billingOption}`);
    setError('');
    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listing_id: listingId,
          plan_id: planId,
          billing_option: billingOption,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        checkout_url?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.checkout_url) {
        setError(data.error || 'Não foi possível iniciar o checkout.');
        return;
      }
      window.location.href = data.checkout_url;
    } catch {
      setError('Erro de conexão com o Mercado Pago.');
    } finally {
      setLoadingKey(null);
    }
  }

  return (
    <div className="space-y-4">
      {!canPay && (
        <p className="rounded-xl border border-status-warning/30 bg-status-warning/5 p-3.5 text-xs text-ink-strong">
          A cobrança só é liberada após a aprovação da curadoria (status atual:{' '}
          <strong>{listingStatus}</strong>). Assim você nunca corre risco de pagar e ter o anúncio
          recusado.
        </p>
      )}

      {error && (
        <p className="rounded-xl border border-status-danger/30 bg-status-danger/10 p-3.5 text-xs font-medium text-status-danger">
          {error}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-2xl border p-5 ${
                isCurrent
                  ? 'border-brand-primary bg-surface ring-1 ring-brand-primary/20'
                  : 'border-hairline bg-surface'
              }`}
            >
              <div>
                <p className="font-serif text-xl font-semibold text-ink-strong">{plan.name}</p>
                <p className="mt-1 text-2xl font-semibold text-brand-primary tabular-nums">
                  {formatCurrencyBRL(plan.price_monthly_cents)}
                  <span className="text-xs font-normal text-ink-muted">/mês</span>
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  Até {plan.entitlements.max_photos} fotos ·{' '}
                  {plan.entitlements.allow_video ? 'Vídeo liberado' : 'Sem vídeo'} ·{' '}
                  {plan.entitlements.allow_reviews ? 'Reviews verificados' : 'Reviews leitura'}
                </p>
              </div>

              <div className="mt-4 space-y-2">
                <Button
                  size="sm"
                  variant="primary"
                  className="w-full"
                  disabled={!canPay || loadingKey !== null}
                  onClick={() => startCheckout(plan.id, 'recurring_monthly')}
                >
                  {loadingKey === `${plan.id}:recurring_monthly`
                    ? 'Abrindo Mercado Pago...'
                    : 'Assinatura Mensal (Cartão)'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  disabled={!canPay || loadingKey !== null}
                  onClick={() => startCheckout(plan.id, 'one_time_30')}
                >
                  {loadingKey === `${plan.id}:one_time_30`
                    ? 'Abrindo Checkout...'
                    : 'Pix / Cartão Avulso (30 dias)'}
                </Button>
                {plan.price_quarterly_cents && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    disabled={!canPay || loadingKey !== null}
                    onClick={() => startCheckout(plan.id, 'one_time_90')}
                  >
                    {loadingKey === `${plan.id}:one_time_90`
                      ? 'Abrindo Checkout...'
                      : `Trimestral 90d · ${formatCurrencyBRL(plan.price_quarterly_cents)}`}
                  </Button>
                )}
                {plan.price_yearly_cents && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full"
                    disabled={!canPay || loadingKey !== null}
                    onClick={() => startCheckout(plan.id, 'one_time_365')}
                  >
                    {loadingKey === `${plan.id}:one_time_365`
                      ? 'Abrindo Checkout...'
                      : `Anual 365d · ${formatCurrencyBRL(plan.price_yearly_cents)}`}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
