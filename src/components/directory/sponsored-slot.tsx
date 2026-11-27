'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Globe2, MapPin, Sparkles, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ActiveCampaignItem } from '@/lib/data/repository';
import type { CampaignPlacement } from '@/types/database';

function emitAdEvent(
  listingId: string,
  campaignId: string,
  eventType: 'ad_impression' | 'ad_click'
) {
  const payload = JSON.stringify({
    listing_id: listingId,
    campaign_id: campaignId,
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

function SponsoredCampaignCard({ item }: { item: ActiveCampaignItem }) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const trackedImpressionRef = useRef(false);
  const { listing } = item;

  useEffect(() => {
    const el = cardRef.current;
    if (!el || trackedImpressionRef.current) return;

    if (typeof IntersectionObserver === 'undefined') {
      trackedImpressionRef.current = true;
      emitAdEvent(listing.id, item.campaign_id, 'ad_impression');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !trackedImpressionRef.current) {
            trackedImpressionRef.current = true;
            emitAdEvent(listing.id, item.campaign_id, 'ad_impression');
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [item.campaign_id, listing.id]);

  const locationLabel = [listing.city, listing.state].filter(Boolean).join(', ');
  const isOnline = listing.service_mode.includes('online');

  return (
    <div
      ref={cardRef}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-brand-accent/40 bg-surface shadow-[0_1px_4px_rgba(15,61,62,0.06)] transition-transform duration-150 hover:-translate-y-0.5 sm:flex-row"
    >
      <Link
        href={`/profissional/${listing.slug}`}
        onClick={() => emitAdEvent(listing.id, item.campaign_id, 'ad_click')}
        className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-subtle sm:w-52 sm:aspect-auto"
      >
        {listing.cover_image_url ? (
          <Image
            src={listing.cover_image_url}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 100vw, 208px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full min-h-36 items-center justify-center bg-brand-primary/5 font-serif text-2xl font-semibold text-brand-primary">
            {listing.title.slice(0, 1).toUpperCase()}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="accent">
              <Sparkles className="h-3 w-3" />
              Destaque Patrocinado
            </Badge>
            {listing.rating_avg !== null && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-strong tabular-nums">
                <Star className="h-3.5 w-3.5 fill-brand-accent text-brand-accent" />
                {listing.rating_avg.toFixed(1)}
                <span className="font-normal text-ink-muted">({listing.reviews_count})</span>
              </span>
            )}
          </div>

          <div>
            <Link
              href={`/profissional/${listing.slug}`}
              onClick={() => emitAdEvent(listing.id, item.campaign_id, 'ad_click')}
              className="font-serif text-lg font-semibold leading-snug text-ink-strong transition-colors group-hover:text-brand-primary"
            >
              {listing.title}
            </Link>
            {(listing.profession || listing.category_name) && (
              <p className="mt-0.5 text-xs font-medium text-brand-primary">
                {listing.profession || listing.category_name}
              </p>
            )}
          </div>

          {listing.short_description && (
            <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">
              {listing.short_description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-2.5 text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-3">
            {locationLabel && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-brand-primary" />
                {locationLabel}
              </span>
            )}
            {isOnline && (
              <span className="inline-flex items-center gap-1">
                <Globe2 className="h-3.5 w-3.5 text-brand-primary" />
                Online
              </span>
            )}
          </div>

          <Link
            href={`/profissional/${listing.slug}`}
            onClick={() => emitAdEvent(listing.id, item.campaign_id, 'ad_click')}
            className="inline-flex items-center gap-1 font-semibold text-brand-primary hover:underline"
          >
            Ver perfil <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SponsoredSlot({
  campaigns,
  placement,
}: {
  campaigns: ActiveCampaignItem[];
  placement: CampaignPlacement;
}) {
  if (campaigns.length === 0) return null;

  const heading =
    placement === 'home_top'
      ? 'Indicações em destaque no Guia'
      : placement === 'category_banner'
        ? 'Especialistas em destaque neste segmento'
        : 'Recomendados para a sua busca';

  return (
    <section aria-label={heading} className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">{heading}</p>
        <Link href="/quero-ser-anunciante" className="text-xs text-brand-primary hover:underline">
          Anuncie em destaque
        </Link>
      </div>
      <div className={campaigns.length > 1 ? 'grid gap-4 lg:grid-cols-2' : 'grid gap-4'}>
        {campaigns.map((item) => (
          <SponsoredCampaignCard key={item.campaign_id} item={item} />
        ))}
      </div>
    </section>
  );
}
