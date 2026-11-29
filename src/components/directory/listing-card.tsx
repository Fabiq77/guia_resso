import Image from 'next/image';
import Link from 'next/link';
import { Globe, MapPin, ShieldCheck, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ListingSummary } from '@/lib/data/repository';
import { resolveCategoryPalette } from '@/lib/theme/category-palettes';

export function ListingCard({ listing }: { listing: ListingSummary }) {
  const isOnline =
    listing.service_mode.includes('online') || listing.service_mode.includes('worldwide');
  const locationLabel = [listing.city, listing.state].filter(Boolean).join(', ');
  const palette = resolveCategoryPalette({
    slug: listing.category_slug ?? '',
    theme_palette: listing.category_palette ?? undefined,
  });

  return (
    <Link
      href={`/profissional/${listing.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-hairline bg-surface shadow-[0_1px_2px_rgba(22,26,29,0.04)] transition-transform duration-150 hover:-translate-y-0.5 hover:border-brand-primary/35"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-subtle">
        {listing.cover_image_url ? (
          <Image
            src={listing.cover_image_url}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-subtle font-serif text-3xl font-semibold text-brand-primary/40">
            {listing.title.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {listing.category_name && (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs"
              style={{ backgroundColor: palette.hero_bg }}
            >
              {listing.category_name}
            </span>
          )}
        </div>
        {(listing.featured || listing.verified_badge !== 'standard') && (
          <div className="absolute right-3 top-3">
            <Badge variant="accent" className="bg-surface/95 shadow-xs">
              <ShieldCheck className="h-3 w-3" />
              {listing.featured ? 'Destaque' : 'Verificado'}
            </Badge>
          </div>
        )}

        {/* Faixa curva sutil na paleta da categoria (estilo referência visual) */}
        <svg
          viewBox="0 0 400 22"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-4 w-full"
        >
          <path
            d="M0,14 Q200,0 400,14 L400,22 L0,22 Z"
            fill={palette.hero_bg}
            fillOpacity="0.92"
          />
        </svg>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-serif text-lg font-semibold leading-snug text-ink-strong group-hover:text-brand-primary">
              {listing.title}
            </h3>
            {listing.rating_avg !== null && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-subtle px-2 py-0.5 text-xs font-semibold text-ink-strong tabular-nums">
                <Star className="h-3.5 w-3.5 fill-brand-accent text-brand-accent" />
                {listing.rating_avg.toFixed(1)}
              </span>
            )}
          </div>

          {listing.profession && (
            <p className="mt-0.5 text-xs font-medium" style={{ color: palette.hero_bg }}>
              {listing.profession}
            </p>
          )}

          {listing.short_description && (
            <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink-muted">
              {listing.short_description}
            </p>
          )}

          {listing.practice_areas.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {listing.practice_areas.slice(0, 2).map((area) => (
                <span
                  key={area}
                  className="rounded-full px-2.5 py-0.5 text-[11px] font-medium text-ink-strong"
                  style={{
                    backgroundColor: palette.soft_bg,
                    border: `1px solid ${palette.border_tint}`,
                  }}
                >
                  {area}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1 truncate">
            {locationLabel ? (
              <>
                <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-primary" />
                <span className="truncate">{locationLabel}</span>
              </>
            ) : (
              <>
                <Globe className="h-3.5 w-3.5 shrink-0 text-brand-primary" />
                <span>Atendimento Online</span>
              </>
            )}
            {locationLabel && isOnline && <span className="text-ink-muted/70">· Online</span>}
          </span>
          {listing.session_price && (
            <span className="shrink-0 font-semibold text-ink-strong tabular-nums">
              {listing.session_price}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
