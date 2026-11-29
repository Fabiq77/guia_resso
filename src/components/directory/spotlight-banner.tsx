'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Bookmark, MapPin, Star } from 'lucide-react';
import type { ListingSummary } from '@/lib/data/repository';
import { resolveCategoryPalette } from '@/lib/theme/category-palettes';

function emitCampaignEvent(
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
      navigator.sendBeacon(
        '/api/analytics/event',
        new Blob([payload], { type: 'application/json' })
      );
      return;
    }
    void fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    });
  } catch {
    // Non-blocking
  }
}

export function SpotlightBanner({
  listing,
  campaignId,
  eyebrow = 'Destaque Curado',
}: {
  listing: ListingSummary;
  campaignId?: string;
  eyebrow?: string;
}) {
  const bannerRef = useRef<HTMLElement | null>(null);
  const impressedRef = useRef(false);

  useEffect(() => {
    if (!campaignId || !bannerRef.current || impressedRef.current) return;
    const el = bannerRef.current;

    if (typeof IntersectionObserver === 'undefined') {
      impressedRef.current = true;
      emitCampaignEvent(listing.id, campaignId, 'ad_impression');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !impressedRef.current) {
            impressedRef.current = true;
            emitCampaignEvent(listing.id, campaignId, 'ad_impression');
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.4 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [campaignId, listing.id]);

  const palette = resolveCategoryPalette({
    slug: listing.category_slug ?? '',
    theme_palette: listing.category_palette ?? undefined,
  });

  const photos = [
    listing.cover_image_url,
    ...listing.gallery_preview_urls,
  ].filter((u): u is string => Boolean(u));

  const locationLabel = [listing.city, listing.state].filter(Boolean).join(', ');

  return (
    <section
      ref={bannerRef}
      aria-label={eyebrow}
      className="overflow-hidden rounded-3xl border border-hairline shadow-sm"
      style={{ backgroundColor: palette.hero_bg }}
    >
      <div className="grid lg:grid-cols-12">
        {/* Mosaico 3 fotos à esquerda */}
        <div className="grid grid-cols-2 gap-1.5 bg-surface p-1.5 lg:col-span-6">
          <div className="relative min-h-48 overflow-hidden rounded-2xl bg-subtle sm:min-h-64">
            {photos[0] ? (
              <Image
                src={photos[0]}
                alt={listing.title}
                fill
                sizes="(max-width: 1024px) 50vw, 320px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center font-serif text-4xl text-brand-primary/35">
                {listing.title.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <div className="grid grid-rows-2 gap-1.5">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                className="relative min-h-24 overflow-hidden rounded-2xl bg-subtle"
              >
                {photos[idx] ? (
                  <Image
                    src={photos[idx]}
                    alt={`${listing.title} - foto ${idx + 1}`}
                    fill
                    sizes="(max-width: 1024px) 50vw, 260px"
                    className="object-cover"
                  />
                ) : photos[0] ? (
                  <Image
                    src={photos[0]}
                    alt={listing.title}
                    fill
                    sizes="(max-width: 1024px) 50vw, 260px"
                    className="object-cover opacity-80"
                  />
                ) : (
                  <div className="h-full w-full" style={{ backgroundColor: palette.soft_bg }} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Painel colorido com curva orgânica SVG */}
        <div className="relative flex flex-col justify-between p-7 text-white sm:p-9 lg:col-span-6">
          {/* Onda mobile no topo */}
          <svg
            viewBox="0 0 400 24"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute -top-5 left-0 h-6 w-full lg:hidden"
          >
            <path d="M0,24 Q200,0 400,24 L400,24 L0,24 Z" fill={palette.hero_bg} />
          </svg>

          {/* Curva desktop à esquerda */}
          <svg
            viewBox="0 0 36 400"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute -left-8 top-0 hidden h-full w-9 lg:block"
          >
            <path d="M36,0 C8,110 8,290 36,400 L36,0 Z" fill={palette.hero_bg} />
          </svg>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-white/90">
              <span className="inline-flex items-center gap-1.5">
                <Bookmark className="h-3.5 w-3.5" />
                {eyebrow}
              </span>
              {listing.category_name && (
                <span
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                  style={{ backgroundColor: palette.accent }}
                >
                  {listing.category_name}
                </span>
              )}
              {listing.rating_avg !== null && (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-current text-amber-300" />
                  {listing.rating_avg.toFixed(1)}
                </span>
              )}
            </div>

            <h2 className="font-serif text-2xl font-semibold text-white sm:text-3xl">
              {listing.title}
            </h2>

            {listing.short_description && (
              <p className="line-clamp-3 text-sm leading-relaxed text-white/90">
                {listing.short_description}
              </p>
            )}

            {locationLabel && (
              <p className="inline-flex items-center gap-1.5 text-xs text-white/80">
                <MapPin className="h-3.5 w-3.5" />
                {locationLabel}
              </p>
            )}
          </div>

          <div className="mt-5">
            <Link
              href={`/profissional/${listing.slug}`}
              onClick={() => {
                if (campaignId) emitCampaignEvent(listing.id, campaignId, 'ad_click');
              }}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold shadow-sm transition-transform hover:scale-[1.02]"
              style={{ color: palette.hero_bg }}
            >
              Ver detalhes do perfil
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
