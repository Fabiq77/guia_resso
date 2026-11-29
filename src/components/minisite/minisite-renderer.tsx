import Image from 'next/image';
import Link from 'next/link';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  CreditCard,
  Globe,
  HelpCircle,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Star,
  Tag,
} from 'lucide-react';
import { CouponCard } from '@/components/directory/coupon-card';
import { ListingCard } from '@/components/directory/listing-card';
import {
  TrackedContactActions,
  TrackListingView,
} from '@/components/directory/tracked-contact-actions';
import { VideoFacade } from '@/components/directory/video-facade';
import { ContactForm } from '@/components/forms/contact-form';
import { ReviewForm } from '@/components/forms/review-form';
import { BookingWidget } from '@/components/minisite/booking-widget';
import { GalleryLightbox } from '@/components/minisite/gallery-lightbox';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import type { ListingDetail, ListingSummary } from '@/lib/data/repository';
import { resolveCategoryPalette } from '@/lib/theme/category-palettes';
import { buildWhatsappUrl } from '@/lib/utils';

const WEEKDAY_LABELS: Record<string, string> = {
  mon: 'Segunda-feira',
  tue: 'Terça-feira',
  wed: 'Quarta-feira',
  thu: 'Quinta-feira',
  fri: 'Sexta-feira',
  sat: 'Sábado',
  sun: 'Domingo',
};

export function MinisiteRenderer({
  listing,
  related = [],
  isPreview = false,
}: {
  listing: ListingDetail;
  related?: ListingSummary[];
  isPreview?: boolean;
}) {
  const palette = resolveCategoryPalette(listing.category);
  const whatsappUrl = buildWhatsappUrl(
    listing.whatsapp || listing.phone,
    `Olá ${listing.title}! Encontrei seu perfil no Guia Ressonantes Quânticos.`
  );
  const locationLabel = [
    listing.neighborhood,
    listing.city,
    listing.state,
    listing.country,
  ]
    .filter(Boolean)
    .join(', ');

  const visibleGallery = listing.gallery_urls.slice(0, listing.entitlements.max_photos);
  const mosaicPhotos = [
    listing.cover_image_url,
    ...visibleGallery,
  ].filter((u): u is string => Boolean(u));

  const visibleVideos = listing.entitlements.allow_video
    ? listing.video_urls.slice(0, listing.entitlements.max_videos)
    : [];

  const fieldLabelMap = new Map<string, string>();
  for (const def of listing.category?.field_schema ?? []) {
    fieldLabelMap.set(def.key, def.label);
  }

  const businessHoursEntries = Object.entries(listing.business_hours ?? {}).filter(
    ([, v]) => Boolean(v && String(v).trim())
  );
  const segmentEntries = Object.entries(listing.segment_fields ?? {}).filter(
    ([, v]) => v !== '' && v !== null && v !== undefined
  );

  const cfg = listing.minisite_config ?? {};
  const services = cfg.services ?? [];
  const highlights = cfg.highlights ?? [];
  const faqs = cfg.faqs ?? [];
  const paymentMethods = cfg.payment_methods ?? [];
  const showBooking = Boolean(
    listing.entitlements.allow_booking && listing.booking_settings
  );

  const template = listing.minisite_template || 'spotlight_mosaic';

  return (
    <div style={palette.cssVars} className="pb-24 lg:pb-12">
      {!isPreview && <TrackListingView listingId={listing.id} />}

      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
          <Link href="/" className="hover:text-brand-primary">
            Início
          </Link>{' '}
          /{' '}
          {listing.category_slug && listing.category_name && (
            <>
              <Link
                href={`/categoria/${listing.category_slug}`}
                className="hover:text-brand-primary"
              >
                {listing.category_name}
              </Link>{' '}
              /{' '}
            </>
          )}
          <span className="font-medium text-ink-strong">{listing.title}</span>
        </nav>

        {/* HERO POR MODELO */}
        {template === 'spotlight_mosaic' && (
          <section
            className="mt-5 overflow-hidden rounded-3xl border border-hairline shadow-sm"
            style={{ backgroundColor: palette.hero_bg }}
          >
            <div className="grid lg:grid-cols-12">
              {/* Mosaico 3 fotos à esquerda */}
              <div className="grid grid-cols-2 gap-1.5 bg-surface p-1.5 lg:col-span-6">
                <div className="relative min-h-56 overflow-hidden rounded-2xl bg-subtle sm:min-h-72">
                  {mosaicPhotos[0] ? (
                    <Image
                      src={mosaicPhotos[0]}
                      alt={listing.title}
                      fill
                      priority
                      sizes="(max-width: 1024px) 50vw, 320px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-serif text-5xl text-brand-primary/30">
                      {listing.title.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="grid grid-rows-2 gap-1.5">
                  {[1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="relative min-h-28 overflow-hidden rounded-2xl bg-subtle"
                    >
                      {mosaicPhotos[idx] ? (
                        <Image
                          src={mosaicPhotos[idx]}
                          alt={`${listing.title} - destaque ${idx + 1}`}
                          fill
                          sizes="(max-width: 1024px) 50vw, 260px"
                          className="object-cover"
                        />
                      ) : mosaicPhotos[0] ? (
                        <Image
                          src={mosaicPhotos[0]}
                          alt={listing.title}
                          fill
                          sizes="(max-width: 1024px) 50vw, 260px"
                          className="object-cover opacity-80"
                        />
                      ) : (
                        <div
                          className="h-full w-full"
                          style={{ backgroundColor: palette.soft_bg }}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Painel curvo na paleta da categoria */}
              <div className="relative flex flex-col justify-between p-7 text-white sm:p-9 lg:col-span-6">
                <svg
                  viewBox="0 0 36 400"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-8 top-0 hidden h-full w-9 lg:block"
                >
                  <path
                    d="M36,0 C8,110 8,290 36,400 L36,0 Z"
                    fill={palette.hero_bg}
                  />
                </svg>

                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {listing.category_name && (
                      <span
                        className="rounded-full px-3 py-1 text-xs font-semibold text-white"
                        style={{ backgroundColor: palette.accent }}
                      >
                        {listing.category_name}
                      </span>
                    )}
                    {(listing.featured || listing.verified_badge !== 'standard') && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Curadoria Verificada
                      </span>
                    )}
                    {listing.rating_avg !== null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-current text-amber-300" />
                        {listing.rating_avg.toFixed(1)} ({listing.reviews_count})
                      </span>
                    )}
                  </div>

                  <div>
                    <h1 className="font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl">
                      {listing.title}
                    </h1>
                    {listing.profession && (
                      <p className="mt-1 text-sm font-medium text-white/85">
                        {listing.profession}
                      </p>
                    )}
                  </div>

                  {(cfg.tagline || listing.short_description) && (
                    <p className="text-sm leading-relaxed text-white/90 sm:text-base">
                      {cfg.tagline || listing.short_description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-4 text-xs text-white/85">
                    {locationLabel && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {locationLabel}
                      </span>
                    )}
                    {listing.service_mode.length > 0 && (
                      <span className="inline-flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5" />
                        {listing.service_mode
                          .map((m) =>
                            m === 'online'
                              ? 'Online'
                              : m === 'presencial'
                                ? 'Presencial'
                                : 'Mundial'
                          )
                          .join(' · ')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  {showBooking && (
                    <a
                      href="#agendar"
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-semibold shadow-sm transition-transform hover:scale-[1.01]"
                      style={{ color: palette.hero_bg }}
                    >
                      <CalendarCheck2 className="h-4 w-4" />
                      Agendar horário
                    </a>
                  )}
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {cfg.cta_label || 'Falar no WhatsApp'}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {template === 'editorial_authority' && (
          <section
            className="mt-5 rounded-3xl border p-7 sm:p-10"
            style={{
              backgroundColor: palette.soft_bg,
              borderColor: palette.border_tint,
            }}
          >
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  {listing.category_name && (
                    <span
                      className="rounded-full px-3 py-1 text-xs font-semibold text-white"
                      style={{ backgroundColor: palette.hero_bg }}
                    >
                      {listing.category_name}
                    </span>
                  )}
                  {(listing.featured || listing.verified_badge !== 'standard') && (
                    <Badge variant="accent">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Curadoria Verificada
                    </Badge>
                  )}
                </div>

                <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-5xl">
                  {listing.title}
                </h1>
                {listing.profession && (
                  <p className="text-base font-medium" style={{ color: palette.hero_bg }}>
                    {listing.profession}
                  </p>
                )}
                {(cfg.tagline || listing.short_description) && (
                  <p className="text-base leading-relaxed text-ink-muted">
                    {cfg.tagline || listing.short_description}
                  </p>
                )}

                {segmentEntries.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {segmentEntries.slice(0, 3).map(([k, v]) => (
                      <span
                        key={k}
                        className="rounded-xl border bg-surface px-3 py-1.5 text-xs text-ink-strong"
                        style={{ borderColor: palette.border_tint }}
                      >
                        <strong className="text-ink-muted">
                          {fieldLabelMap.get(k) ?? k.replace(/_/g, ' ')}:
                        </strong>{' '}
                        {typeof v === 'boolean' ? (v ? 'Sim' : 'Não') : String(v)}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-3 pt-2">
                  {showBooking && (
                    <a
                      href="#agendar"
                      className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white"
                      style={{ backgroundColor: palette.hero_bg }}
                    >
                      <CalendarCheck2 className="h-4 w-4" />
                      Agendar consulta
                    </a>
                  )}
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-xl border bg-surface px-5 text-sm font-semibold text-ink-strong"
                      style={{ borderColor: palette.border_tint }}
                    >
                      <MessageCircle className="h-4 w-4" />
                      {cfg.cta_label || 'WhatsApp Direto'}
                    </a>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative aspect-[4/4] overflow-hidden rounded-3xl border border-hairline bg-surface shadow-sm">
                  {listing.cover_image_url || listing.profile?.avatar_url ? (
                    <Image
                      src={listing.cover_image_url || listing.profile!.avatar_url!}
                      alt={listing.title}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 420px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-serif text-6xl text-brand-primary/30">
                      {listing.title.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {template === 'vitrine_showcase' && (
          <section className="mt-5 overflow-hidden rounded-3xl border border-hairline bg-surface shadow-sm">
            <div className="relative aspect-[21/9] min-h-56 w-full bg-subtle">
              {listing.cover_image_url ? (
                <Image
                  src={listing.cover_image_url}
                  alt={listing.title}
                  fill
                  priority
                  sizes="(max-width: 1200px) 100vw, 1152px"
                  className="object-cover"
                />
              ) : (
                <div
                  className="flex h-full items-center justify-center font-serif text-5xl text-white"
                  style={{ backgroundColor: palette.hero_bg }}
                >
                  {listing.title.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div
                className="absolute inset-x-0 bottom-0 h-2"
                style={{ backgroundColor: palette.hero_bg }}
              />
            </div>

            <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-2 lg:col-span-8">
                <div className="flex flex-wrap items-center gap-2">
                  {listing.category_name && (
                    <span
                      className="rounded-full px-3 py-1 text-xs font-semibold text-white"
                      style={{ backgroundColor: palette.hero_bg }}
                    >
                      {listing.category_name}
                    </span>
                  )}
                  {listing.rating_avg !== null && (
                    <Badge variant="neutral" className="tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-brand-accent text-brand-accent" />
                      {listing.rating_avg.toFixed(1)} ({listing.reviews_count})
                    </Badge>
                  )}
                </div>
                <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-4xl">
                  {listing.title}
                </h1>
                {(cfg.tagline || listing.short_description) && (
                  <p className="text-sm text-ink-muted sm:text-base">
                    {cfg.tagline || listing.short_description}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5 lg:col-span-4 lg:justify-end">
                {showBooking && (
                  <a
                    href="#agendar"
                    className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white"
                    style={{ backgroundColor: palette.hero_bg }}
                  >
                    <CalendarCheck2 className="h-4 w-4" />
                    Agendar
                  </a>
                )}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-hairline bg-canvas px-5 text-sm font-semibold text-ink-strong"
                  >
                    <MessageCircle className="h-4 w-4 text-brand-primary" />
                    WhatsApp
                  </a>
                )}
              </div>
            </div>
          </section>
        )}

        {/* CORPO PRINCIPAL + SIDEBAR */}
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            {/* Diferenciais */}
            {highlights.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {highlights.map((hl) => (
                  <div
                    key={hl}
                    className="flex items-start gap-2.5 rounded-2xl border p-4"
                    style={{
                      backgroundColor: palette.soft_bg,
                      borderColor: palette.border_tint,
                    }}
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0"
                      style={{ color: palette.hero_bg }}
                    />
                    <span className="text-sm font-medium text-ink-strong">{hl}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Serviços & Valores */}
            {services.length > 0 && (
              <Card>
                <CardContent className="space-y-4 pt-6">
                  <h2 className="font-serif text-xl font-semibold text-ink-strong">
                    Serviços &amp; Atendimentos
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {services.map((srv, idx) => (
                      <div
                        key={`${srv.name}-${idx}`}
                        className="rounded-2xl border border-hairline bg-canvas p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-serif text-base font-semibold text-ink-strong">
                            {srv.name}
                          </h3>
                          {srv.price && (
                            <span
                              className="shrink-0 text-sm font-semibold tabular-nums"
                              style={{ color: palette.hero_bg }}
                            >
                              {srv.price}
                            </span>
                          )}
                        </div>
                        {srv.duration && (
                          <p className="mt-0.5 text-xs text-ink-muted">{srv.duration}</p>
                        )}
                        {srv.description && (
                          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                            {srv.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Sobre o atendimento */}
            {listing.description && (
              <Card>
                <CardContent className="space-y-3 pt-6">
                  <h2 className="font-serif text-xl font-semibold text-ink-strong">
                    Sobre o atendimento
                  </h2>
                  <div className="space-y-3 whitespace-pre-line text-sm leading-relaxed text-ink-muted sm:text-base">
                    {listing.description}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Áreas de atuação e campos técnicos do segmento */}
            {(listing.practice_areas.length > 0 || segmentEntries.length > 0) && (
              <Card>
                <CardContent className="space-y-5 pt-6">
                  {listing.practice_areas.length > 0 && (
                    <div>
                      <h2 className="font-serif text-xl font-semibold text-ink-strong">
                        Áreas de atuação &amp; Especialidades
                      </h2>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {listing.practice_areas.map((area) => (
                          <span
                            key={area}
                            className="rounded-full border border-hairline bg-subtle/70 px-3 py-1 text-xs font-medium text-ink-strong"
                          >
                            {area}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {segmentEntries.length > 0 && (
                    <div className="border-t border-hairline pt-4">
                      <h3 className="text-sm font-semibold text-ink-strong">
                        Informações técnicas / Registro
                      </h3>
                      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                        {segmentEntries.map(([key, val]) => {
                          const label = fieldLabelMap.get(key) ?? key.replace(/_/g, ' ');
                          const isUrl =
                            typeof val === 'string' && /^https?:\/\//i.test(val.trim());
                          return (
                            <div key={key} className="rounded-xl bg-canvas p-3">
                              <dt className="text-xs text-ink-muted">{label}</dt>
                              <dd className="mt-0.5 text-sm font-medium text-ink-strong break-words">
                                {typeof val === 'boolean' ? (
                                  val ? (
                                    'Sim'
                                  ) : (
                                    'Não'
                                  )
                                ) : isUrl ? (
                                  <a
                                    href={String(val)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-brand-primary underline"
                                  >
                                    {String(val)}
                                  </a>
                                ) : (
                                  String(val)
                                )}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Localização, Horários & Formas de Pagamento */}
            {(businessHoursEntries.length > 0 ||
              cfg.address_line ||
              paymentMethods.length > 0) && (
              <Card>
                <CardContent className="grid gap-6 pt-6 sm:grid-cols-2">
                  {(locationLabel || cfg.address_line || paymentMethods.length > 0) && (
                    <div className="space-y-4">
                      {(locationLabel || cfg.address_line) && (
                        <div>
                          <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-strong">
                            <MapPin className="h-4 w-4 text-brand-primary" />
                            Localização &amp; Atendimento
                          </h2>
                          {locationLabel && (
                            <p className="mt-1 text-sm text-ink-muted">{locationLabel}</p>
                          )}
                          {cfg.address_line && (
                            <p className="mt-1 text-xs text-ink-muted">{cfg.address_line}</p>
                          )}
                        </div>
                      )}

                      {paymentMethods.length > 0 && (
                        <div>
                          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                            <CreditCard className="h-3.5 w-3.5" />
                            Formas de pagamento
                          </h3>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {paymentMethods.map((pm) => (
                              <Badge key={pm} variant="neutral">
                                {pm}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {businessHoursEntries.length > 0 && cfg.show_hours !== false && (
                    <div>
                      <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink-strong">
                        <Clock className="h-4 w-4 text-brand-primary" />
                        Horários de atendimento
                      </h2>
                      <dl className="mt-2 space-y-1.5 text-sm">
                        {businessHoursEntries.map(([day, hours]) => (
                          <div key={day} className="flex justify-between gap-3">
                            <dt className="text-ink-muted">
                              {WEEKDAY_LABELS[day] ?? day}
                            </dt>
                            <dd className="font-medium text-ink-strong tabular-nums">
                              {hours}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Bloco de Autoridade do Responsável */}
            {listing.profile && (listing.profile.bio || listing.profile.avatar_url) && (
              <Card>
                <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center">
                  {listing.profile.avatar_url && (
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-hairline bg-subtle">
                      <Image
                        src={listing.profile.avatar_url}
                        alt={listing.profile.full_name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand-accent">
                      Profissional Responsável
                    </p>
                    <h2 className="font-serif text-lg font-semibold text-ink-strong">
                      {listing.profile.full_name}
                    </h2>
                    {listing.profile.bio && (
                      <p className="text-sm leading-relaxed text-ink-muted">
                        {listing.profile.bio}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Galeria com Lightbox */}
            <GalleryLightbox images={visibleGallery} title={listing.title} />

            {/* Vídeos */}
            {visibleVideos.length > 0 && (
              <div className="space-y-4">
                <h2 className="font-serif text-xl font-semibold text-ink-strong">
                  Vídeos de apresentação
                </h2>
                <div className="grid gap-4">
                  {visibleVideos.map((vUrl, idx) => (
                    <VideoFacade
                      key={`${vUrl}-${idx}`}
                      url={vUrl}
                      title={`${listing.title} - Vídeo ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Cupons */}
            {listing.coupons.length > 0 && (
              <div className="space-y-4">
                <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink-strong">
                  <Tag className="h-5 w-5 text-brand-accent" />
                  Cupons disponíveis
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {listing.coupons.map((cp) => (
                    <CouponCard key={cp.id} coupon={cp} />
                  ))}
                </div>
              </div>
            )}

            {/* Widget de Agendamento */}
            {showBooking && listing.booking_settings && (
              <BookingWidget
                listingId={listing.id}
                listingTitle={listing.title}
                serviceModes={listing.service_mode}
                settings={listing.booking_settings}
                isPreview={isPreview}
              />
            )}

            {/* Perguntas Frequentes (FAQ) */}
            {faqs.length > 0 && (
              <Card>
                <CardContent className="space-y-3 pt-6">
                  <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink-strong">
                    <HelpCircle className="h-5 w-5 text-brand-primary" />
                    Perguntas Frequentes
                  </h2>
                  <div className="divide-y divide-hairline">
                    {faqs.map((item, idx) => (
                      <details key={idx} className="py-3 group">
                        <summary className="cursor-pointer list-none font-medium text-ink-strong">
                          {item.question}
                        </summary>
                        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                          {item.answer}
                        </p>
                      </details>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Avaliações Verificadas */}
            <Card id="avaliar">
              <CardContent className="space-y-4 pt-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-semibold text-ink-strong">
                    Avaliações Verificadas
                  </h2>
                  {listing.rating_avg !== null && (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink-strong tabular-nums">
                      <Star className="h-4 w-4 fill-brand-accent text-brand-accent" />
                      {listing.rating_avg.toFixed(1)} · {listing.reviews_count} avaliação(ões)
                    </span>
                  )}
                </div>

                {listing.reviews.length > 0 ? (
                  <div className="space-y-4">
                    {listing.reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-hairline bg-canvas/60 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold text-ink-strong">
                            {rev.reviewer_name}
                          </p>
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: rev.rating }).map((_, i) => (
                              <Star
                                key={i}
                                className="h-3.5 w-3.5 fill-brand-accent text-brand-accent"
                              />
                            ))}
                          </div>
                        </div>
                        <p className="mt-2 text-sm text-ink-muted">{rev.comment}</p>
                        {rev.owner_reply && (
                          <div className="mt-3 border-l-2 border-brand-primary pl-3 text-xs text-ink-muted">
                            <span className="font-semibold text-brand-primary">
                              Resposta do anunciante:
                            </span>{' '}
                            {rev.owner_reply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">
                    Este perfil ainda não possui avaliações públicas moderadas.
                  </p>
                )}

                {!isPreview && (
                  <ReviewForm listingId={listing.id} listingTitle={listing.title} />
                )}
              </CardContent>
            </Card>
          </div>

          {/* Barra Lateral Sticky */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="sticky top-24 space-y-6">
              <Card>
                <CardContent className="space-y-5 pt-6">
                  {listing.session_price && (
                    <div className="border-b border-hairline pb-4">
                      <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                        Valor de referência
                      </p>
                      <p
                        className="mt-1 font-serif text-2xl font-semibold tabular-nums"
                        style={{ color: palette.hero_bg }}
                      >
                        {listing.session_price}
                      </p>
                    </div>
                  )}

                  {showBooking && (
                    <a
                      href="#agendar"
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors"
                      style={{
                        backgroundColor: palette.soft_bg,
                        borderColor: palette.border_tint,
                        color: palette.hero_bg,
                      }}
                    >
                      <CalendarCheck2 className="h-4 w-4" />
                      Agendar horário online
                    </a>
                  )}

                  <TrackedContactActions
                    listingId={listing.id}
                    whatsappUrl={whatsappUrl}
                    phoneNumber={listing.phone}
                    instagramUrl={listing.instagram_url}
                    websiteUrl={listing.website_url}
                    ctaLabel={cfg.cta_label || 'Chamar no WhatsApp'}
                  />

                  <div className="border-t border-hairline pt-4">
                    <p className="mb-3 font-serif text-lg font-semibold text-ink-strong">
                      Enviar mensagem direta
                    </p>
                    {isPreview ? (
                      <p className="text-xs text-ink-muted">
                        Formulário de contato desabilitado na pré-visualização administrativa.
                      </p>
                    ) : (
                      <ContactForm
                        formType="listing_inquiry"
                        listingId={listing.id}
                        submitLabel="Enviar para o anunciante"
                        messagePlaceholder={`Olá ${listing.title}, gostaria de saber sobre horários e atendimento...`}
                      />
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </aside>
        </div>

        {/* Relacionados */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-hairline pt-12">
            <h2 className="font-serif text-2xl font-semibold text-ink-strong">
              Outros profissionais em {listing.category_name}
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Barra Fixa Mobile */}
      {(whatsappUrl || showBooking) && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-surface/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-md items-center gap-2.5">
            {showBooking && (
              <a
                href="#agendar"
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 text-xs font-semibold text-ink-strong"
              >
                <CalendarCheck2 className="h-4 w-4 text-brand-primary" />
                Agendar
              </a>
            )}
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-3 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
