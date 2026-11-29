import type { Listing, Plan, PlanEntitlements } from '@/types/database';

export const DEFAULT_ENTITLEMENTS: PlanEntitlements = {
  max_photos: 5,
  allow_video: false,
  max_videos: 0,
  allow_coupons: false,
  max_coupons: 0,
  allow_reviews: false,
  verified_badge: 'standard',
  search_boost: 0,
  allow_ads: false,
  analytics_level: 'basic',
  allow_booking: false,
  allowed_templates: ['spotlight_mosaic'],
};

export function resolveListingEntitlements(
  plan?: Pick<Plan, 'entitlements'> | null,
  overrides?: Partial<PlanEntitlements> | null
): PlanEntitlements {
  const merged: PlanEntitlements = {
    ...DEFAULT_ENTITLEMENTS,
    ...(plan?.entitlements ?? {}),
    ...(overrides ?? {}),
  };
  if (!Array.isArray(merged.allowed_templates) || merged.allowed_templates.length === 0) {
    merged.allowed_templates = ['spotlight_mosaic'];
  }
  return merged;
}

export interface QualityChecklistItem {
  key: string;
  label: string;
  passed: boolean;
  weight: number;
  href: string;
}

export function calculateListingQualityScore(
  listing: Partial<Listing>
): { score: number; items: QualityChecklistItem[] } {
  const cleanDescription = (listing.description ?? '').trim();
  const isPlaceholder = /lorem ipsum/i.test(cleanDescription);

  const items: QualityChecklistItem[] = [
    {
      key: 'cover',
      label: 'Imagem de capa definida',
      passed: Boolean(listing.cover_image_url),
      weight: 20,
      href: '/painel/anuncio?etapa=3',
    },
    {
      key: 'description',
      label: 'Descrição detalhada e autoral (mín. 120 caracteres)',
      passed: cleanDescription.length >= 120 && !isPlaceholder,
      weight: 25,
      href: '/painel/anuncio?etapa=1',
    },
    {
      key: 'practice_areas',
      label: 'Pelo menos 2 áreas de atuação ou dores atendidas',
      passed: (listing.practice_areas?.length ?? 0) >= 2,
      weight: 15,
      href: '/painel/anuncio?etapa=1',
    },
    {
      key: 'location_mode',
      label: 'Modalidade (Presencial/Online) e localização preenchidas',
      passed:
        (listing.service_mode?.length ?? 0) > 0 &&
        (Boolean(listing.city) || listing.service_mode?.includes('online') === true),
      weight: 15,
      href: '/painel/anuncio?etapa=2',
    },
    {
      key: 'contact',
      label: 'WhatsApp ou telefone válido informado',
      passed: Boolean(listing.whatsapp || listing.phone),
      weight: 15,
      href: '/painel/anuncio?etapa=3',
    },
    {
      key: 'price_hours',
      label: 'Faixa de valor ou horários de atendimento informados',
      passed:
        Boolean(listing.session_price) ||
        Object.keys(listing.business_hours ?? {}).length > 0,
      weight: 10,
      href: '/painel/anuncio?etapa=2',
    },
  ];

  const score = items.reduce((acc, item) => acc + (item.passed ? item.weight : 0), 0);
  return { score, items };
}
