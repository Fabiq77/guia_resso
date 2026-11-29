'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { formatCurrencyBRL } from '@/lib/utils';
import type { Plan } from '@/types/database';

type BillingCycle = 'monthly' | 'quarterly' | 'yearly';

export function PricingGrid({ plans }: { plans: Plan[] }) {
  const [cycle, setCycle] = useState<BillingCycle>('monthly');

  function priceFor(plan: Plan) {
    if (cycle === 'quarterly' && plan.price_quarterly_cents) {
      return { cents: plan.price_quarterly_cents, suffix: '/trimestre' };
    }
    if (cycle === 'yearly' && plan.price_yearly_cents) {
      return { cents: plan.price_yearly_cents, suffix: '/ano' };
    }
    return { cents: plan.price_monthly_cents, suffix: '/mês' };
  }

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl border border-hairline bg-surface p-1">
        {(
          [
            ['monthly', 'Mensal'],
            ['quarterly', 'Trimestral'],
            ['yearly', 'Anual (2 meses grátis)'],
          ] as [BillingCycle, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setCycle(key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${cycle === key
                ? 'bg-brand-primary text-white'
                : 'text-ink-muted hover:text-ink-strong'
              }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const { cents, suffix } = priceFor(plan);
          const ent = plan.entitlements;
          const features = [
            'Mini-site SEO + botão WhatsApp rastreado',
            `Até ${ent.max_photos} fotos otimizadas em WebP`,
            ent.allow_video ? `Até ${ent.max_videos} vídeos incorporados` : 'Sem vídeo incorporado',
            ent.allow_coupons ? `Até ${ent.max_coupons} cupons promocionais` : 'Sem publicação de cupons',
            ent.allow_reviews ? 'Reviews verificados com resposta' : 'Reviews somente leitura',
            ent.allow_booking
              ? 'Agendamento online integrado no mini-site'
              : 'Agendamento online: disponível em planos superiores',
            `${(ent.allowed_templates ?? ['spotlight_mosaic']).length} modelo(s) de mini-site`,
            ent.allow_ads ? 'Prioridade máxima + Ads internos' : `Boost na busca: +${ent.search_boost}`,
            ent.analytics_level === 'full' ? 'Analytics completo de conversão' : 'Métricas básicas',
          ];

          return (
            <Card
              key={plan.id}
              className={
                plan.highlighted
                  ? 'border-brand-primary ring-1 ring-brand-primary/25 shadow-md'
                  : undefined
              }
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-2xl font-semibold text-ink-strong">{plan.name}</h3>
                  {plan.highlighted && (
                    <Badge variant="accent">
                      <Sparkles className="h-3 w-3" />
                      Mais escolhido
                    </Badge>
                  )}
                </div>
                {plan.description && (
                  <p className="mt-2 text-sm text-ink-muted">{plan.description}</p>
                )}
                <p className="pt-4 text-3xl font-semibold text-brand-primary tabular-nums">
                  {formatCurrencyBRL(cents)}
                  <span className="text-sm font-normal text-ink-muted">{suffix}</span>
                </p>
              </CardHeader>
              <CardContent className="space-y-5">
                <ul className="space-y-2.5 text-sm text-ink-muted">
                  {features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={`/cadastrar?plano=${encodeURIComponent(plan.slug)}&next=${encodeURIComponent('/painel/anuncio')}`}
                  className={`inline-flex h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold transition-colors ${plan.highlighted
                      ? 'bg-brand-primary text-white hover:bg-brand-primary-hover'
                      : 'border border-hairline bg-canvas text-ink-strong hover:bg-subtle'
                    }`}
                >
                  Começar com {plan.name}
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
