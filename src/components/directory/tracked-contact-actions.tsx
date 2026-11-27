'use client';

import { useEffect } from 'react';
import { ExternalLink, Instagram, MessageCircle } from 'lucide-react';
import type { AnalyticsEventType } from '@/types/database';

function trackEvent(listingId: string, eventType: AnalyticsEventType) {
  const payload = JSON.stringify({
    listing_id: listingId,
    event_type: eventType,
    referrer_path: typeof window !== 'undefined' ? window.location.pathname : null,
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
    trackEvent(listingId, 'listing_view');
  }, [listingId]);

  return null;
}

interface TrackedContactActionsProps {
  listingId: string;
  whatsappUrl: string | null;
  instagramUrl: string | null;
  websiteUrl: string | null;
}

export function TrackedContactActions({
  listingId,
  whatsappUrl,
  instagramUrl,
  websiteUrl,
}: TrackedContactActionsProps) {
  return (
    <div className="space-y-2.5">
      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent(listingId, 'whatsapp_click')}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary-hover"
        >
          <MessageCircle className="h-4 w-4" />
          Chamar no WhatsApp
        </a>
      )}

      {instagramUrl && (
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent(listingId, 'instagram_click')}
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
          onClick={() => trackEvent(listingId, 'website_click')}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink-strong transition-colors hover:bg-subtle"
        >
          <ExternalLink className="h-4 w-4 text-brand-primary" />
          Acessar Site
        </a>
      )}
    </div>
  );
}
