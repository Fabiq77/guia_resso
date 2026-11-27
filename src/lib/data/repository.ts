import 'server-only';
import fs from 'fs';
import path from 'path';
import type {
  BlogPost,
  Category,
  Listing,
  Plan,
  PlanEntitlements,
  Profile,
} from '@/types/database';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { createClient as createServerSupabase } from '@/lib/supabase/server';
import { extractWhatsappDigits, slugify, stripLegacyShortcodes } from '@/lib/utils';

export interface ReviewItem {
  id: string;
  listing_id: string;
  reviewer_name: string;
  rating: number;
  comment: string;
  owner_reply: string | null;
  created_at: string;
}

export interface CouponItem {
  id: string;
  listing_id: string | null;
  listing_title?: string;
  listing_slug?: string;
  title: string;
  code: string | null;
  description: string | null;
  discount_label: string | null;
  external_url: string | null;
  expires_at: string | null;
}

export interface ListingSummary {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  profession: string | null;
  practice_areas: string[];
  service_mode: string[];
  city: string | null;
  state: string | null;
  country: string;
  session_price: string | null;
  cover_image_url: string | null;
  featured: boolean;
  is_courtesy: boolean;
  category_slug: string | null;
  category_name: string | null;
  plan_slug: string | null;
  verified_badge: 'standard' | 'verified' | 'premium';
  search_boost: number;
  rating_avg: number | null;
  reviews_count: number;
}

export interface ListingDetail extends ListingSummary {
  description: string | null;
  neighborhood: string | null;
  business_hours: Record<string, string>;
  segment_fields: Record<string, string | boolean>;
  whatsapp: string | null;
  phone: string | null;
  public_email: string | null;
  instagram_url: string | null;
  website_url: string | null;
  gallery_urls: string[];
  video_urls: string[];
  published_at: string | null;
  profile: Pick<
    Profile,
    'id' | 'full_name' | 'slug' | 'bio' | 'avatar_url' | 'session_price' | 'instagram_url' | 'website_url'
  > | null;
  category: Category | null;
  entitlements: PlanEntitlements;
  reviews: ReviewItem[];
  coupons: CouponItem[];
}

export interface CategoryWithCount extends Category {
  listings_count: number;
}

export interface LegalPageData {
  title: string;
  slug: string;
  content_text: string;
  published_at: string;
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  return (
    Boolean(url) &&
    Boolean(anon) &&
    !url.includes('YOUR_PROJECT') &&
    !anon.includes('your-anon-key')
  );
}

const FALLBACK_CATEGORIES: Category[] = [
  {
    id: 'cat-1',
    parent_id: null,
    name: 'Saúde & Terapias',
    slug: 'saude-e-terapias',
    description:
      'Terapeutas integrativos, psicólogos, médicos, nutricionistas e profissionais dedicados ao equilíbrio físico, mental e emocional.',
    seo_title: 'Saúde e Terapias | Guia Ressonantes Quânticos',
    seo_description:
      'Encontre terapeutas, psicólogos e profissionais de saúde com curadoria por confiança, presencial ou online.',
    icon: 'heart-pulse',
    field_schema: [
      { key: 'registro_profissional', label: 'Registro Profissional (CRP/CRM/ABRATH)', type: 'text', placeholder: 'Ex.: CRP 06/123456' },
      { key: 'convenios', label: 'Convênios / Reembolso', type: 'text', placeholder: 'Particular / Reembolso' },
      { key: 'link_agendamento', label: 'Link de agendamento online', type: 'url', placeholder: 'https://...' },
    ],
    sort_order: 1,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
  {
    id: 'cat-2',
    parent_id: null,
    name: 'Clínicas & Veterinária',
    slug: 'clinicas-e-veterinaria',
    description:
      'Clínicas multidisciplinares, odontológicas, hospitais veterinários e cuidados especializados para pessoas e pets.',
    seo_title: 'Clínicas e Veterinária | Guia Ressonantes Quânticos',
    seo_description: 'Clínicas médicas, odontológicas e veterinárias selecionadas.',
    icon: 'stethoscope',
    field_schema: [
      { key: 'registro_rt', label: 'Registro do Responsável Técnico (CRM/CRMV/CRO)', type: 'text' },
      { key: 'plantao_24h', label: 'Atendimento 24h / Emergência', type: 'boolean' },
      { key: 'especialidades_clinica', label: 'Especialidades da clínica', type: 'text' },
    ],
    sort_order: 2,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
  {
    id: 'cat-3',
    parent_id: null,
    name: 'Advocacia & Jurídico',
    slug: 'advocacia-e-juridico',
    description:
      'Advogados, mediadores e consultorias jurídicas atuando com ética, clareza e transparência.',
    seo_title: 'Advocacia e Jurídico | Guia Ressonantes Quânticos',
    seo_description: 'Advogados e consultores jurídicos verificados com atendimento presencial ou online.',
    icon: 'scale',
    field_schema: [
      { key: 'oab_numero', label: 'Número OAB', type: 'text', placeholder: 'OAB/SP 123.456' },
      { key: 'areas_direito', label: 'Áreas de atuação jurídica', type: 'text' },
      { key: 'primeira_consulta', label: 'Formato da 1ª consulta', type: 'text' },
    ],
    sort_order: 3,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
  {
    id: 'cat-4',
    parent_id: null,
    name: 'Imóveis & Imobiliárias',
    slug: 'imoveis-e-imobiliarias',
    description:
      'Imobiliárias, corretores e proprietários oferecendo imóveis para compra, venda, locação ou temporada.',
    seo_title: 'Imóveis e Imobiliárias | Guia Ressonantes Quânticos',
    seo_description: 'Imobiliárias e corretores com curadoria para venda, locação e temporada.',
    icon: 'building-2',
    field_schema: [
      { key: 'creci', label: 'CRECI', type: 'text', placeholder: 'CRECI-SP 123456-F' },
      { key: 'tipo_operacao', label: 'Operações atendidas', type: 'text' },
      { key: 'link_catalogo_imoveis', label: 'Link do catálogo de imóveis', type: 'url' },
    ],
    sort_order: 4,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
  {
    id: 'cat-5',
    parent_id: null,
    name: 'Beleza & Estética',
    slug: 'beleza-e-estetica',
    description:
      'Clínicas de estética, salões de beleza, cuidados integrativos e bem-estar estético.',
    seo_title: 'Beleza e Estética | Guia Ressonantes Quânticos',
    seo_description: 'Profissionais e espaços de beleza e estética curados para atendimento de confiança.',
    icon: 'sparkles',
    field_schema: [
      { key: 'servicos_principais', label: 'Principais procedimentos', type: 'text' },
      { key: 'atendimento_domicilio', label: 'Atende a domicílio', type: 'boolean' },
      { key: 'link_agendamento', label: 'Link de agenda', type: 'url' },
    ],
    sort_order: 5,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
  {
    id: 'cat-6',
    parent_id: null,
    name: 'Educação & Mentoria',
    slug: 'educacao-e-mentoria',
    description:
      'Professores particulares, idiomas, mentorias profissionais e desenvolvimento humano.',
    seo_title: 'Educação e Mentoria | Guia Ressonantes Quânticos',
    seo_description: 'Professores, cursos e mentores para aulas particulares ou em grupo.',
    icon: 'graduation-cap',
    field_schema: [
      { key: 'nivel_ensino', label: 'Público / Nível', type: 'text' },
      { key: 'modalidade_aula', label: 'Formato', type: 'text' },
      { key: 'aula_experimental', label: 'Aula experimental', type: 'boolean' },
    ],
    sort_order: 6,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
  {
    id: 'cat-7',
    parent_id: null,
    name: 'Comércio & Moda',
    slug: 'comercio-e-moda',
    description:
      'Lojas físicas e online, vestuário, alimentação saudável e produtos autorais.',
    seo_title: 'Comércio e Moda | Guia Ressonantes Quânticos',
    seo_description: 'Lojas, marcas e comércios selecionados com atendimento direto.',
    icon: 'shopping-bag',
    field_schema: [
      { key: 'link_catalogo', label: 'Link da loja / catálogo', type: 'url' },
      { key: 'faz_entrega', label: 'Faz entrega / envio nacional', type: 'boolean' },
      { key: 'formas_pagamento', label: 'Formas de pagamento', type: 'text' },
    ],
    sort_order: 7,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
  {
    id: 'cat-8',
    parent_id: null,
    name: 'Serviços & Consultoria',
    slug: 'servicos-e-consultoria',
    description:
      'Consultores financeiros, tecnologia, marketing, contabilidade e serviços especializados para pessoas e empresas.',
    seo_title: 'Serviços e Consultoria | Guia Ressonantes Quânticos',
    seo_description: 'Prestadores de serviços e consultores confiáveis para sua empresa ou vida pessoal.',
    icon: 'briefcase',
    field_schema: [
      { key: 'segmento_atendimento', label: 'Público atendido', type: 'text' },
      { key: 'cnpj_mei', label: 'CNPJ / MEI', type: 'text' },
      { key: 'link_portfolio', label: 'Link de portfólio', type: 'url' },
    ],
    sort_order: 8,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
];

const FALLBACK_PLANS: Plan[] = [
  {
    id: 'plan-essencial',
    name: 'Essencial',
    slug: 'essencial',
    description: 'Presença profissional organizada com mini-site, SEO no Google e botão de WhatsApp rastreado.',
    price_monthly_cents: 3990,
    price_quarterly_cents: 10990,
    price_yearly_cents: 39900,
    mp_preapproval_plan_id: null,
    entitlements: {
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
    },
    highlighted: false,
    sort_order: 1,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
  {
    id: 'plan-profissional',
    name: 'Profissional',
    slug: 'profissional',
    description: 'Mini-site completo com vídeo, cupons, avaliações verificadas, selo de curadoria e métricas detalhadas.',
    price_monthly_cents: 6990,
    price_quarterly_cents: 18990,
    price_yearly_cents: 69900,
    mp_preapproval_plan_id: null,
    entitlements: {
      max_photos: 12,
      allow_video: true,
      max_videos: 2,
      allow_coupons: true,
      max_coupons: 2,
      allow_reviews: true,
      verified_badge: 'verified',
      search_boost: 20,
      allow_ads: false,
      analytics_level: 'full',
    },
    highlighted: true,
    sort_order: 2,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
  {
    id: 'plan-destaque',
    name: 'Destaque',
    slug: 'destaque',
    description: 'Máxima visibilidade na Home e na busca, até 20 fotos, 5 vídeos, cupons e elegibilidade a campanhas internas.',
    price_monthly_cents: 11990,
    price_quarterly_cents: 32990,
    price_yearly_cents: 119900,
    mp_preapproval_plan_id: null,
    entitlements: {
      max_photos: 20,
      allow_video: true,
      max_videos: 5,
      allow_coupons: true,
      max_coupons: 5,
      allow_reviews: true,
      verified_badge: 'premium',
      search_boost: 50,
      allow_ads: true,
      analytics_level: 'full',
    },
    highlighted: false,
    sort_order: 3,
    active: true,
    created_at: '2026-11-27T00:00:00Z',
  },
];

interface RawLegacyListing {
  legacy_wp_id: number;
  legacy_vendor_id: number | null;
  title: string;
  slug: string;
  published_at: string;
  description_text: string;
  excerpt: string;
  categories: string[];
  practice_areas: string[];
  city: string[];
  state: string[];
  country: string[];
  service_mode: string[];
  profession: string[];
  extra_tags: string[];
  featured: boolean;
  hourly_rate: string;
  cover_image_webp: string | null;
  gallery_webp: string[];
  whatsapp_links: string[];
  instagram_links: string[];
  video_urls: string[];
}

interface RawLegacyVendor {
  legacy_wp_id: number;
  name: string;
  slug: string;
  bio_text: string;
  session_price: string;
  verified: boolean;
  avatar_webp: string | null;
  whatsapp_links: string[];
  instagram_links: string[];
}

interface RawLegacyBlogPost {
  legacy_wp_id: number;
  title: string;
  slug: string;
  published_at: string;
  excerpt: string;
  content_text: string;
  categories: string[];
  tags: string[];
  cover_image_webp: string | null;
}

interface RawLegacyPage {
  legacy_wp_id: number;
  title: string;
  slug: string;
  published_at: string;
  content_text: string;
}

function readJsonFile<T>(filename: string): T[] {
  try {
    const filePath = path.join(process.cwd(), 'migration', 'data', filename);
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T[];
  } catch {
    return [];
  }
}

function mapLegacyCatSlug(l: RawLegacyListing): string {
  const rawCats = l.categories.join(' ').toLowerCase();
  const title = l.title.toLowerCase();
  if (title.includes('vet') || title.includes('clínica') || title.includes('clinica') || title.includes('dentista')) {
    return 'clinicas-e-veterinaria';
  }
  if (title.includes('estética') || title.includes('estetica') || title.includes('esteticista')) {
    return 'beleza-e-estetica';
  }
  if (rawCats.includes('imóveis') || rawCats.includes('imoveis') || title.includes('imobili') || title.includes('casa')) {
    return 'imoveis-e-imobiliarias';
  }
  if (title.includes('inglês') || title.includes('ingles') || title.includes('professor')) {
    return 'educacao-e-mentoria';
  }
  if (rawCats.includes('estabelecimentos') || title.includes('roupas') || title.includes('quiosque') || title.includes('shoes')) {
    return 'comercio-e-moda';
  }
  if (title.includes('investidor') || rawCats.includes('serviços') || rawCats.includes('servicos')) {
    return 'servicos-e-consultoria';
  }
  return 'saude-e-terapias';
}

function normalizeServiceModes(modes: string[]): string[] {
  const set = new Set<string>();
  for (const m of modes) {
    const low = m.toLowerCase();
    if (low.includes('online') || low.includes('virtual')) set.add('online');
    if (low.includes('presencial') || low.includes('físico') || low.includes('fisico')) set.add('presencial');
    if (low.includes('worldwide')) set.add('worldwide');
  }
  if (set.size === 0) set.add('online');
  return Array.from(set);
}

function toLegacyMediaUrl(relWebp: string | null): string | null {
  if (!relWebp) return null;
  return `/legacy-media/${relWebp.replace(/\\/g, '/').replace(/^\/+/, '')}`;
}

function cleanDescription(raw: string, fallbackTitle: string): string {
  const cleaned = stripLegacyShortcodes(raw || '');
  if (!cleaned || /lorem ipsum/i.test(cleaned)) {
    return `${fallbackTitle} — Perfil integrante do Guia Comercial Ressonantes Quânticos. Entre em contato diretamente pelo WhatsApp ou formulário para horários e disponibilidade.`;
  }
  return cleaned;
}

interface LegacyBundle {
  listings: ListingDetail[];
  blogPosts: BlogPost[];
  legalPages: LegalPageData[];
  coupons: CouponItem[];
}

let cachedFallback: LegacyBundle | null = null;

function loadFallbackBundle(): LegacyBundle {
  if (cachedFallback) return cachedFallback;

  const rawListings = readJsonFile<RawLegacyListing>('listings.json');
  const rawVendors = readJsonFile<RawLegacyVendor>('vendors.json');
  const rawPosts = readJsonFile<RawLegacyBlogPost>('blog_posts.json');
  const rawPages = readJsonFile<RawLegacyPage>('legal_pages.json');

  const catMap = new Map(FALLBACK_CATEGORIES.map((c) => [c.slug, c]));
  const vendorById = new Map(rawVendors.map((v) => [v.legacy_wp_id, v]));
  const profPlan = FALLBACK_PLANS[1];
  const destPlan = FALLBACK_PLANS[2];

  const sampleCoupons: CouponItem[] = [
    {
      id: 'cupom-1',
      listing_id: 'legacy-320',
      listing_title: 'Terapeuta Fabiana',
      listing_slug: 'terapeuta-fabiana',
      title: '15% na primeira sessão integrativa',
      code: 'RESSONANTE15',
      description: 'Válido para novos atendimentos online mediante apresentação do código no WhatsApp.',
      discount_label: '15% OFF',
      external_url: null,
      expires_at: null,
    },
    {
      id: 'cupom-2',
      listing_id: 'legacy-5490',
      listing_title: 'Nova Fase Estética',
      listing_slug: 'nova-fase-estetica',
      title: 'Avaliação estética cortesia',
      code: 'NOVAFASESITE',
      description: 'Agende avaliação presencial informando que encontrou pelo Guia Ressonantes Quânticos.',
      discount_label: 'Avaliação Cortesia',
      external_url: null,
      expires_at: null,
    },
  ];

  const listings: ListingDetail[] = rawListings.map((l) => {
    const catSlug = mapLegacyCatSlug(l);
    const cat = catMap.get(catSlug) ?? FALLBACK_CATEGORIES[0];
    const vendor = l.legacy_vendor_id ? vendorById.get(l.legacy_vendor_id) : undefined;
    const plan = l.featured ? destPlan : profPlan;
    const desc = cleanDescription(l.description_text, l.title);
    const waDigits = extractWhatsappDigits(l.whatsapp_links[0] ?? vendor?.whatsapp_links[0]);
    const priceRaw = l.hourly_rate || vendor?.session_price || '';
    const sessionPrice = priceRaw ? (priceRaw.includes('R$') ? priceRaw : `R$ ${priceRaw}`) : null;
    const listingCoupons = sampleCoupons.filter((c) => c.listing_slug === l.slug);

    const sampleReviews: ReviewItem[] = l.featured
      ? [
          {
            id: `rev-${l.legacy_wp_id}-1`,
            listing_id: `legacy-${l.legacy_wp_id}`,
            reviewer_name: 'Cliente Verificado',
            rating: 5,
            comment: 'Atendimento claro, acolhedor e pontual. Recomendo pelo comprometimento.',
            owner_reply: 'Muito obrigado pela confiança!',
            created_at: '2023-02-10T12:00:00Z',
          },
        ]
      : [];

    return {
      id: `legacy-${l.legacy_wp_id}`,
      title: l.title.trim(),
      slug: l.slug || slugify(l.title),
      short_description: desc.slice(0, 180) + (desc.length > 180 ? '...' : ''),
      description: desc,
      profession: l.profession[0] ?? cat.name,
      practice_areas: Array.from(new Set([...l.practice_areas, ...l.extra_tags])).filter(Boolean),
      service_mode: normalizeServiceModes(l.service_mode),
      city: l.city[0] ?? null,
      state: l.state[0] ?? null,
      country: l.country[0] ?? 'Brasil',
      neighborhood: null,
      business_hours: {},
      segment_fields: {},
      whatsapp: waDigits,
      phone: null,
      public_email: null,
      instagram_url: l.instagram_links[0] ?? vendor?.instagram_links[0] ?? null,
      website_url: null,
      session_price: sessionPrice,
      cover_image_url: toLegacyMediaUrl(l.cover_image_webp) ?? toLegacyMediaUrl(vendor?.avatar_webp ?? null),
      gallery_urls: l.gallery_webp.map((g) => toLegacyMediaUrl(g)).filter((x): x is string => Boolean(x)),
      video_urls: l.video_urls,
      featured: l.featured,
      is_courtesy: true,
      category_slug: cat.slug,
      category_name: cat.name,
      plan_slug: plan.slug,
      verified_badge: plan.entitlements.verified_badge,
      search_boost: plan.entitlements.search_boost,
      rating_avg: sampleReviews.length ? 5 : null,
      reviews_count: sampleReviews.length,
      published_at: l.published_at,
      profile: vendor
        ? {
            id: `vendor-${vendor.legacy_wp_id}`,
            full_name: vendor.name,
            slug: vendor.slug,
            bio: stripLegacyShortcodes(vendor.bio_text || '') || null,
            avatar_url: toLegacyMediaUrl(vendor.avatar_webp),
            session_price: vendor.session_price || null,
            instagram_url: vendor.instagram_links[0] ?? null,
            website_url: null,
          }
        : null,
      category: cat,
      entitlements: resolveListingEntitlements(plan, null),
      reviews: sampleReviews,
      coupons: listingCoupons,
    };
  });

  const blogPosts: BlogPost[] = rawPosts
    .map((p) => ({
      id: `blog-${p.legacy_wp_id}`,
      title: p.title.trim(),
      slug: p.slug,
      excerpt: stripLegacyShortcodes(p.excerpt || p.content_text.slice(0, 190)),
      content_markdown: stripLegacyShortcodes(p.content_text),
      cover_image_url: toLegacyMediaUrl(p.cover_image_webp),
      category: p.categories[0] ?? 'Descobertas',
      tags: p.tags,
      seo_title: p.title.trim(),
      seo_description: stripLegacyShortcodes(p.excerpt || p.content_text.slice(0, 155)),
      status: 'published' as const,
      legacy_wp_id: p.legacy_wp_id,
      published_at: p.published_at,
      created_at: p.published_at,
      updated_at: p.published_at,
    }))
    .sort((a, b) => (b.published_at ?? '').localeCompare(a.published_at ?? ''));

  const legalPages: LegalPageData[] = rawPages.map((pg) => ({
    title: pg.title.trim(),
    slug: pg.slug,
    content_text: stripLegacyShortcodes(pg.content_text),
    published_at: pg.published_at,
  }));

  cachedFallback = { listings, blogPosts, legalPages, coupons: sampleCoupons };
  return cachedFallback;
}

export async function getCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      const [{ data: cats }, { data: rows }] = await Promise.all([
        supabase.from('categories').select('*').eq('active', true).order('sort_order'),
        supabase.from('listings').select('category_id').eq('status', 'published'),
      ]);
      if (cats?.length) {
        const counts = new Map<string, number>();
        for (const r of rows ?? []) {
          if (r.category_id) counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1);
        }
        return (cats as Category[]).map((c) => ({
          ...c,
          listings_count: counts.get(c.id) ?? 0,
        }));
      }
    } catch {
      // Fallback to local snapshot if Supabase isn't seeded yet
    }
  }

  const { listings } = loadFallbackBundle();
  return FALLBACK_CATEGORIES.map((c) => ({
    ...c,
    listings_count: listings.filter((l) => l.category_slug === c.slug).length,
  }));
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      const { data } = await supabase
        .from('categories')
        .select('*')
        .eq('slug', slug)
        .eq('active', true)
        .maybeSingle();
      if (data) return data as Category;
    } catch {
      // Fallback
    }
  }
  return FALLBACK_CATEGORIES.find((c) => c.slug === slug) ?? null;
}

export async function getPlans(): Promise<Plan[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      const { data } = await supabase
        .from('plans')
        .select('*')
        .eq('active', true)
        .order('sort_order');
      if (data?.length) return data as Plan[];
    } catch {
      // Fallback
    }
  }
  return FALLBACK_PLANS;
}

export interface SearchListingsParams {
  q?: string;
  category?: string;
  state?: string;
  city?: string;
  mode?: string;
}

function sortSummaries(items: ListingSummary[]): ListingSummary[] {
  return [...items].sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.search_boost !== b.search_boost) return b.search_boost - a.search_boost;
    return a.title.localeCompare(b.title, 'pt-BR');
  });
}

export async function searchListings(params: SearchListingsParams = {}): Promise<ListingSummary[]> {
  const q = (params.q ?? '').trim().toLowerCase();
  const categorySlug = (params.category ?? '').trim().toLowerCase();
  const stateFilter = (params.state ?? '').trim().toLowerCase();
  const cityFilter = (params.city ?? '').trim().toLowerCase();
  const modeFilter = (params.mode ?? '').trim().toLowerCase();

  let pool: ListingSummary[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      const { data } = await supabase
        .from('listings')
        .select(
          `
          id, title, slug, short_description, profession, practice_areas, service_mode,
          city, state, country, session_price, cover_image_url, featured, is_courtesy,
          category:categories(name, slug),
          plan:plans(slug, entitlements)
        `
        )
        .eq('status', 'published');

      if (data?.length) {
        pool = data.map((row) => {
          const cat = Array.isArray(row.category) ? row.category[0] : row.category;
          const plan = Array.isArray(row.plan) ? row.plan[0] : row.plan;
          const ent = resolveListingEntitlements(plan as Pick<Plan, 'entitlements'> | null);
          return {
            id: row.id,
            title: row.title,
            slug: row.slug,
            short_description: row.short_description,
            profession: row.profession,
            practice_areas: row.practice_areas ?? [],
            service_mode: row.service_mode ?? [],
            city: row.city,
            state: row.state,
            country: row.country ?? 'Brasil',
            session_price: row.session_price,
            cover_image_url: row.cover_image_url,
            featured: row.featured,
            is_courtesy: row.is_courtesy,
            category_slug: cat?.slug ?? null,
            category_name: cat?.name ?? null,
            plan_slug: plan?.slug ?? null,
            verified_badge: ent.verified_badge,
            search_boost: ent.search_boost,
            rating_avg: null,
            reviews_count: 0,
          };
        });
      }
    } catch {
      // Fallback
    }
  }

  if (pool.length === 0) {
    pool = loadFallbackBundle().listings;
  }

  const filtered = pool.filter((item) => {
    if (categorySlug && item.category_slug?.toLowerCase() !== categorySlug) return false;
    if (stateFilter && slugify(item.state ?? '') !== slugify(stateFilter) && !(item.state ?? '').toLowerCase().includes(stateFilter)) {
      return false;
    }
    if (cityFilter && slugify(item.city ?? '') !== slugify(cityFilter) && !(item.city ?? '').toLowerCase().includes(cityFilter)) {
      return false;
    }
    if (modeFilter && !item.service_mode.some((m) => m.toLowerCase() === modeFilter)) {
      return false;
    }
    if (q) {
      const haystack = [
        item.title,
        item.short_description ?? '',
        item.profession ?? '',
        item.category_name ?? '',
        item.city ?? '',
        item.state ?? '',
        ...item.practice_areas,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  return sortSummaries(filtered);
}

export async function getFeaturedListings(limit = 6): Promise<ListingSummary[]> {
  const all = await searchListings();
  return all.slice(0, limit);
}

export async function getListingBySlug(slug: string): Promise<{
  listing: ListingDetail;
  related: ListingSummary[];
} | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      const { data: row } = await supabase
        .from('listings')
        .select(
          `
          *,
          profile:profiles(id, full_name, slug, bio, avatar_url, session_price, instagram_url, website_url),
          category:categories(*),
          plan:plans(*)
        `
        )
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();

      if (row) {
        const typed = row as unknown as Listing & {
          profile: ListingDetail['profile'];
          category: Category | null;
          plan: Plan | null;
        };
        const ent = resolveListingEntitlements(typed.plan, typed.entitlement_overrides);
        const [{ data: revs }, { data: cps }] = await Promise.all([
          supabase
            .from('reviews')
            .select('id, listing_id, reviewer_name, rating, comment, owner_reply, created_at')
            .eq('listing_id', typed.id)
            .eq('status', 'approved')
            .order('created_at', { ascending: false }),
          supabase
            .from('coupons')
            .select('id, listing_id, title, code, description, discount_label, external_url, expires_at')
            .eq('listing_id', typed.id)
            .eq('active', true),
        ]);

        const reviews = (revs ?? []) as ReviewItem[];
        const ratingAvg = reviews.length
          ? Number((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1))
          : null;

        const detail: ListingDetail = {
          id: typed.id,
          title: typed.title,
          slug: typed.slug,
          short_description: typed.short_description,
          description: typed.description,
          profession: typed.profession,
          practice_areas: typed.practice_areas ?? [],
          service_mode: typed.service_mode ?? [],
          city: typed.city,
          state: typed.state,
          country: typed.country ?? 'Brasil',
          neighborhood: typed.neighborhood,
          business_hours: typed.business_hours ?? {},
          segment_fields: typed.segment_fields ?? {},
          whatsapp: typed.whatsapp,
          phone: typed.phone,
          public_email: typed.public_email,
          instagram_url: typed.instagram_url,
          website_url: typed.website_url,
          session_price: typed.session_price,
          cover_image_url: typed.cover_image_url,
          gallery_urls: (typed.gallery_urls ?? []).slice(0, ent.max_photos),
          video_urls: ent.allow_video ? (typed.video_urls ?? []).slice(0, ent.max_videos) : [],
          featured: typed.featured,
          is_courtesy: typed.is_courtesy,
          category_slug: typed.category?.slug ?? null,
          category_name: typed.category?.name ?? null,
          plan_slug: typed.plan?.slug ?? null,
          verified_badge: ent.verified_badge,
          search_boost: ent.search_boost,
          rating_avg: ratingAvg,
          reviews_count: reviews.length,
          published_at: typed.published_at,
          profile: typed.profile ?? null,
          category: typed.category ?? null,
          entitlements: ent,
          reviews,
          coupons: ent.allow_coupons ? ((cps ?? []) as CouponItem[]) : [],
        };

        const related = (
          await searchListings({ category: detail.category_slug ?? undefined })
        )
          .filter((item) => item.slug !== detail.slug)
          .slice(0, 3);

        return { listing: detail, related };
      }
    } catch {
      // Fallback
    }
  }

  const bundle = loadFallbackBundle();
  const found = bundle.listings.find((l) => l.slug === slug);
  if (!found) return null;
  const related = sortSummaries(
    bundle.listings.filter((l) => l.slug !== slug && l.category_slug === found.category_slug)
  ).slice(0, 3);
  return { listing: found, related };
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      const { data } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('status', 'published')
        .order('published_at', { ascending: false });
      if (data?.length) return data as BlogPost[];
    } catch {
      // Fallback
    }
  }
  return loadFallbackBundle().blogPosts;
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      const { data } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();
      if (data) return data as BlogPost;
    } catch {
      // Fallback
    }
  }
  return loadFallbackBundle().blogPosts.find((p) => p.slug === slug) ?? null;
}

export async function getActiveCoupons(): Promise<CouponItem[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabase();
      const { data } = await supabase
        .from('coupons')
        .select('id, listing_id, title, code, description, discount_label, external_url, expires_at, listing:listings(title, slug)')
        .eq('active', true);
      if (data?.length) {
        return data.map((c) => {
          const lst = Array.isArray(c.listing) ? c.listing[0] : c.listing;
          return {
            id: c.id,
            listing_id: c.listing_id,
            listing_title: lst?.title,
            listing_slug: lst?.slug,
            title: c.title,
            code: c.code,
            description: c.description,
            discount_label: c.discount_label,
            external_url: c.external_url,
            expires_at: c.expires_at,
          };
        });
      }
    } catch {
      // Fallback
    }
  }
  return loadFallbackBundle().coupons;
}

export async function getLegalPageBySlug(slug: string): Promise<LegalPageData | null> {
  return loadFallbackBundle().legalPages.find((p) => p.slug === slug) ?? null;
}

export async function getFilterFacets(): Promise<{
  states: string[];
  cities: { city: string; state: string; slugCity: string; slugState: string }[];
}> {
  const all = await searchListings();
  const stateSet = new Set<string>();
  const cityMap = new Map<string, { city: string; state: string; slugCity: string; slugState: string }>();

  for (const item of all) {
    if (item.state) stateSet.add(item.state);
    if (item.city && item.state) {
      const key = `${slugify(item.state)}:${slugify(item.city)}`;
      if (!cityMap.has(key)) {
        cityMap.set(key, {
          city: item.city,
          state: item.state,
          slugCity: slugify(item.city),
          slugState: slugify(item.state),
        });
      }
    }
  }

  return {
    states: Array.from(stateSet).sort((a, b) => a.localeCompare(b, 'pt-BR')),
    cities: Array.from(cityMap.values()).sort((a, b) => a.city.localeCompare(b.city, 'pt-BR')),
  };
}

export async function getAllSitemapEntries() {
  const [categories, listings, posts] = await Promise.all([
    getCategoriesWithCounts(),
    searchListings(),
    getBlogPosts(),
  ]);

  const catCityPairs = new Map<string, { cat: string; state: string; city: string }>();
  for (const l of listings) {
    if (l.category_slug && l.state && l.city) {
      const key = `${l.category_slug}/${slugify(l.state)}/${slugify(l.city)}`;
      catCityPairs.set(key, {
        cat: l.category_slug,
        state: slugify(l.state),
        city: slugify(l.city),
      });
    }
  }

  return {
    categories,
    listings,
    posts,
    catCityPairs: Array.from(catCityPairs.values()),
  };
}
