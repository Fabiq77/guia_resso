'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type { CouponItem } from '@/lib/data/repository';

export function CouponCard({ coupon }: { coupon: CouponItem }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!coupon.code) return;
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <Card className="flex flex-col justify-between">
      <CardContent className="space-y-4 pt-6">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="accent">
            <Tag className="h-3 w-3" />
            {coupon.discount_label || 'Benefício'}
          </Badge>
          {coupon.listing_slug && coupon.listing_title && (
            <Link
              href={`/profissional/${coupon.listing_slug}`}
              className="text-xs font-medium text-brand-primary hover:underline"
            >
              {coupon.listing_title}
            </Link>
          )}
        </div>

        <div>
          <h3 className="font-serif text-xl font-semibold text-ink-strong">{coupon.title}</h3>
          {coupon.description && (
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{coupon.description}</p>
          )}
        </div>

        {coupon.code && (
          <div className="flex items-center justify-between rounded-xl border border-dashed border-brand-primary/40 bg-subtle/60 px-3.5 py-2.5">
            <code className="font-mono text-sm font-semibold tracking-wider text-brand-primary">
              {coupon.code}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1 text-xs font-medium text-ink-strong shadow-xs hover:bg-canvas cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-status-success" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copiar
                </>
              )}
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
