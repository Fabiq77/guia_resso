import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Globe, MapPin, ShieldCheck, Star, Tag } from 'lucide-react';
import { CouponCard } from '@/components/directory/coupon-card';
import { ListingCard } from '@/components/directory/listing-card';
import {
  TrackedContactActions,
  TrackListingView,
} from '@/components/directory/tracked-contact-actions';
import { VideoFacade } from '@/components/directory/video-facade';
import { ContactForm } from '@/components/forms/contact-form';
import { ReviewForm } from '@/components/forms/review-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { getListingBySlug } from '@/lib/data/repository';
import { buildWhatsappUrl } from '@/lib/utils';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getListingBySlug(slug);
  if (!data) return { title: 'Profissional não encontrado' };

  const { listing } = data;
  return {
    title: `${listing.title}${listing.city ? ` em ${listing.city}` : ''}`,
    description: listing.short_description || `${listing.title} no Guia Comercial Ressonantes Quânticos.`,
    openGraph: listing.cover_image_url
      ? { images: [{ url: listing.cover_image_url, alt: listing.title }] }
      : undefined,
  };
}

export default async function ListingMiniSitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getListingBySlug(slug);
  if (!data) notFound();

  const { listing, related } = data;
  const whatsappUrl = buildWhatsappUrl(
    listing.whatsapp || listing.phone,
    `Olá ${listing.title}! Encontrei seu perfil no Guia Ressonantes Quânticos.`
  );
  const locationLabel = [listing.city, listing.state, listing.country].filter(Boolean).join(', ');
  const visibleGallery = listing.gallery_urls.slice(0, listing.entitlements.max_photos);
  const visibleVideos = listing.entitlements.allow_video
    ? listing.video_urls.slice(0, listing.entitlements.max_videos)
    : [];

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: listing.title,
    description: listing.short_description || listing.description,
    url: `${siteUrl}/profissional/${listing.slug}`,
    image: listing.cover_image_url
      ? listing.cover_image_url.startsWith('http')
        ? listing.cover_image_url
        : `${siteUrl}${listing.cover_image_url}`
      : undefined,
    address:
      listing.city || listing.state
        ? {
            '@type': 'PostalAddress',
            addressLocality: listing.city ?? undefined,
            addressRegion: listing.state ?? undefined,
            addressCountry: listing.country || 'BR',
          }
        : undefined,
  };
  if (listing.rating_avg !== null && listing.reviews_count > 0) {
    jsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: listing.rating_avg,
      reviewCount: listing.reviews_count,
    };
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <TrackListingView listingId={listing.id} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav aria-label="Breadcrumb" className="text-xs text-ink-muted">
        <Link href="/" className="hover:text-brand-primary">
          Início
        </Link>{' '}
        /{' '}
        {listing.category_slug && listing.category_name && (
          <>
            <Link href={`/categoria/${listing.category_slug}`} className="hover:text-brand-primary">
              {listing.category_name}
            </Link>{' '}
            /{' '}
          </>
        )}
        <span className="font-medium text-ink-strong">{listing.title}</span>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-12">
        {/* Coluna Principal */}
        <div className="space-y-8 lg:col-span-8">
          {/* Capa */}
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-3xl border border-hairline bg-subtle">
            {listing.cover_image_url ? (
              <Image
                src={listing.cover_image_url}
                alt={listing.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 66vw"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center font-serif text-5xl font-semibold text-brand-primary/30">
                {listing.title.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>

          {/* Cabeçalho */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {listing.category_name && (
                <Badge variant="primary">{listing.category_name}</Badge>
              )}
              {(listing.featured || listing.verified_badge !== 'standard') && (
                <Badge variant="accent">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Curadoria Verificada
                </Badge>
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

            <div className="flex flex-wrap items-center gap-4 text-sm text-ink-muted">
              {listing.profession && (
                <span className="font-medium text-brand-primary">{listing.profession}</span>
              )}
              {locationLabel && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-brand-primary" />
                  {locationLabel}
                </span>
              )}
              {listing.service_mode.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-brand-primary" />
                  {listing.service_mode
                    .map((m) =>
                      m === 'online' ? 'Online' : m === 'presencial' ? 'Presencial' : 'Mundial'
                    )
                    .join(' · ')}
                </span>
              )}
            </div>
          </div>

          {/* Descrição */}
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

          {/* Áreas de atuação e campos do segmento */}
          {(listing.practice_areas.length > 0 ||
            Object.keys(listing.segment_fields).length > 0) && (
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

                {Object.keys(listing.segment_fields).length > 0 && (
                  <div className="border-t border-hairline pt-4">
                    <h3 className="text-sm font-semibold text-ink-strong">
                      Informações técnicas / Registro
                    </h3>
                    <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                      {Object.entries(listing.segment_fields).map(([key, val]) => (
                        <div key={key} className="rounded-xl bg-canvas p-3">
                          <dt className="text-xs text-ink-muted">{key.replace(/_/g, ' ')}</dt>
                          <dd className="mt-0.5 text-sm font-medium text-ink-strong">
                            {typeof val === 'boolean' ? (val ? 'Sim' : 'Não') : String(val)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Galeria */}
          {visibleGallery.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-serif text-xl font-semibold text-ink-strong">Galeria</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {visibleGallery.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-hairline bg-subtle"
                  >
                    <Image
                      src={imgUrl}
                      alt={`${listing.title} - foto ${idx + 1}`}
                      fill
                      sizes="(max-width: 640px) 100vw, 400px"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Vídeos (Lazy Facade) */}
          {visibleVideos.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-serif text-xl font-semibold text-ink-strong">
                Vídeos de apresentação
              </h2>
              <div className="grid gap-4">
                {visibleVideos.map((vUrl, idx) => (
                  <VideoFacade key={`${vUrl}-${idx}`} url={vUrl} title={`${listing.title} - Vídeo ${idx + 1}`} />
                ))}
              </div>
            </div>
          )}

          {/* Cupons do anunciante */}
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
                        <p className="text-sm font-semibold text-ink-strong">{rev.reviewer_name}</p>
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

              <ReviewForm listingId={listing.id} listingTitle={listing.title} />
            </CardContent>
          </Card>
        </div>

        {/* Barra Lateral de Contato */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="sticky top-24 space-y-6">
            <Card>
              <CardContent className="space-y-5 pt-6">
                {listing.session_price && (
                  <div className="border-b border-hairline pb-4">
                    <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                      Valor de referência
                    </p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-brand-primary tabular-nums">
                      {listing.session_price}
                    </p>
                  </div>
                )}

                <TrackedContactActions
                  listingId={listing.id}
                  whatsappUrl={whatsappUrl}
                  instagramUrl={listing.instagram_url}
                  websiteUrl={listing.website_url}
                />

                {!whatsappUrl && !listing.instagram_url && !listing.website_url && (
                  <p className="text-xs text-ink-muted">
                    Use o formulário abaixo para falar diretamente com {listing.title}.
                  </p>
                )}

                <div className="border-t border-hairline pt-4">
                  <p className="mb-3 font-serif text-lg font-semibold text-ink-strong">
                    Enviar mensagem direta
                  </p>
                  <ContactForm
                    formType="listing_inquiry"
                    listingId={listing.id}
                    submitLabel="Enviar para o anunciante"
                    messagePlaceholder={`Olá ${listing.title}, gostaria de saber sobre horários e atendimento...`}
                  />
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
  );
}
