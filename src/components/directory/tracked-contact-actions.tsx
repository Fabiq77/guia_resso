'use client';

import { useEffect } from 'react';
import { ExternalLink, Instagram, MessageCircle, Phone } from 'lucide-react';
import { ORIGIN_STORAGE_KEY } from '@/components/layout/navigation-origin-tracker';
import type { AnalyticsEventType } from '@/types/database';

function resolveOriginLabel(): string {
  if (typeof window === 'undefined') return 'direct';

  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source')?.trim();
    if (utmSource) {
      return `utm:${utmSource}`.slice(0, 120);
    }

    const stored = sessionStorage.getItem(ORIGIN_STORAGE_KEY);
    if (stored && !stored.startsWith('/profissional/')) {
      return stored.slice(0, 280);
    }

    if (document.referrer) {
      const refUrl = new URL(document.referrer);
      if (refUrl.origin === window.location.origin) {
        if (!refUrl.pathname.startsWith('/profissional/')) {
          return `${refUrl.pathname}${refUrl.search}`.slice(0, 280);
        }
      } else {
        return `ext:${refUrl.hostname}`.slice(0, 150);
      }
    }
  } catch {
    // Fallback to direct
  }

  return 'direct';
}

export function trackListingEvent(listingId: string, eventType: AnalyticsEventType) {
  const payload = JSON.stringify({
    listing_id: listingId,
    event_type: eventType,
    referrer_path: resolveOriginLabel(),
  });

  try {
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/event', blob);
      return;
    }
    void fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    });
  } catch {
    // Non-blocking telemetry
  }
}

export function TrackListingView({ listingId }: { listingId: string }) {
  useEffect(() => {
    trackListingEvent(listingId, 'listing_view');
  }, [listingId]);

  return null;
}

interface TrackedContactActionsProps {
  listingId: string;
  whatsappUrl: string | null;
  phoneNumber?: string | null;
  instagramUrl: string | null;
  websiteUrl: string | null;
  ctaLabel?: string;
}

export function TrackedContactActions({
  listingId,
  whatsappUrl,
  phoneNumber,
  instagramUrl,
  websiteUrl,
  ctaLabel = 'Chamar no WhatsApp',
}: TrackedContactActionsProps) {
  const telHref = phoneNumber
    ? `tel:${phoneNumber.replace(/[^+\d]/g, '')}`
    : null;

  return (
    <div className="space-y-2.5">
      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackListingEvent(listingId, 'whatsapp_click')}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary-hover"
        >
          <MessageCircle className="h-4 w-4" />
          {ctaLabel}
        </a>
      )}

      {telHref && phoneNumber && (
        <a
          href={telHref}
          onClick={() => trackListingEvent(listingId, 'phone_click')}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink-strong transition-colors hover:bg-subtle"
        >
          <Phone className="h-4 w-4 text-brand-primary" />
          Ligar: {phoneNumber}
        </a>
      )}

      {instagramUrl && (
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackListingEvent(listingId, 'instagram_click')}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink-strong transition-colors hover:bg-subtle"
        >
          <Instagram className="h-4 w-4 text-brand-primary" />
          Ver Instagram
        </a>
      )}

      {websiteUrl && (
        <a
          href={websiteUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackListingEvent(listingId, 'website_click')}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink-strong transition-colors hover:bg-subtle"
        >
          <ExternalLink className="h-4 w-4 text-brand-primary" />
          Acessar Site
        </a>
      )}
    </div>
  );
}
