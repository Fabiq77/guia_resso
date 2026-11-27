import 'server-only';
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import type {
  BlogPost,
  CampaignPlacement,
  Category,
  Listing,
  Plan,
  PlanEntitlements,
  Profile,
} from '@/types/database';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { createAdminClient } from '@/lib/supabase/admin';
import { slugify, stripLegacyShortcodes } from '@/lib/utils';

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

export interface ActiveCampaignItem {
  campaign_id: string;
  placement: CampaignPlacement;
  priority: number;
  starts_at: string;
  ends_at: string;
  listing: ListingSummary;
}

function getPublicSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }
  return createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function getCategoriesWithCounts(): Promise<CategoryWithCount[]> {
  const supabase = getPublicSupabase();
  const [{ data: cats, error: catErr }, { data: rows, error: listErr }] = await Promise.all([
    supabase.from('categories').select('*').eq('active', true).order('sort_order'),
    supabase.from('listings').select('category_id').eq('status', 'published'),
  ]);

  if (catErr) throw new Error(`categories query failed: ${catErr.message}`);
  if (listErr) throw new Error(`listings count query failed: ${listErr.message}`);

  const counts = new Map<string, number>();
  for (const r of rows ?? []) {
    if (r.category_id) counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1);
  }

  return ((cats ?? []) as Category[]).map((c) => ({
    ...c,
    listings_count: counts.get(c.id) ?? 0,
  }));
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = getPublicSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .eq('active', true)
    .maybeSingle();
  if (error) throw new Error(`category query failed: ${error.message}`);
  return (data as Category | null) ?? null;
}

export async function getPlans(): Promise<Plan[]> {
  const supabase = getPublicSupabase();
  const { data, error } = await supabase
    .from('plans')
    .select('*')
    .eq('active', true)
    .order('sort_order');
  if (error) throw new Error(`plans query failed: ${error.message}`);
  return (data ?? []) as Plan[];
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

  const supabase = getPublicSupabase();
  const [{ data, error }, { data: revRows }] = await Promise.all([
    supabase
      .from('listings')
      .select(
        `
        id, title, slug, short_description, profession, practice_areas, service_mode,
        city, state, country, session_price, cover_image_url, featured, is_courtesy,
        entitlement_overrides,
        category:categories(name, slug),
        plan:plans(slug, entitlements)
      `
      )
      .eq('status', 'published'),
    supabase.from('reviews').select('listing_id, rating').eq('status', 'approved'),
  ]);

  if (error) throw new Error(`listings query failed: ${error.message}`);

  const revStats = new Map<string, { sum: number; count: number }>();
  for (const r of revRows ?? []) {
    const cur = revStats.get(r.listing_id) ?? { sum: 0, count: 0 };
    cur.sum += r.rating;
    cur.count += 1;
    revStats.set(r.listing_id, cur);
  }

  const pool: ListingSummary[] = (data ?? []).map((row) => {
    const cat = Array.isArray(row.category) ? row.category[0] : row.category;
    const plan = Array.isArray(row.plan) ? row.plan[0] : row.plan;
    const ent = resolveListingEntitlements(
      plan as Pick<Plan, 'entitlements'> | null,
      row.entitlement_overrides as Partial<PlanEntitlements> | null
    );
    const rs = revStats.get(row.id);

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
      rating_avg: rs ? Number((rs.sum / rs.count).toFixed(1)) : null,
      reviews_count: rs?.count ?? 0,
    };
  });

  const filtered = pool.filter((item) => {
    if (categorySlug && item.category_slug?.toLowerCase() !== categorySlug) return false;
    if (
      stateFilter &&
      slugify(item.state ?? '') !== slugify(stateFilter) &&
      !(item.state ?? '').toLowerCase().includes(stateFilter)
    ) {
      return false;
    }
    if (
      cityFilter &&
      slugify(item.city ?? '') !== slugify(cityFilter) &&
      !(item.city ?? '').toLowerCase().includes(cityFilter)
    ) {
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
  const supabase = getPublicSupabase();
  const { data: row, error } = await supabase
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

  if (error) throw new Error(`listing detail query failed: ${error.message}`);
  if (!row) return null;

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

export async function getBlogPosts(): Promise<BlogPost[]> {
  const supabase = getPublicSupabase();
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('status', 'published')
    .order('published_at', { ascending: false });
  if (error) throw new Error(`blog_posts query failed: ${error.message}`);
  return (data ?? []) as BlogPost[];
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const supabase = getPublicSupabase();
  const { data, error } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  if (error) throw new Error(`blog_post query failed: ${error.message}`);
  return (data as BlogPost | null) ?? null;
}

export async function getActiveCoupons(): Promise<CouponItem[]> {
  const supabase = getPublicSupabase();
  const { data, error } = await supabase
    .from('coupons')
    .select('id, listing_id, title, code, description, discount_label, external_url, expires_at, listing:listings(title, slug)')
    .eq('active', true);

  if (error) throw new Error(`coupons query failed: ${error.message}`);

  return (data ?? []).map((c) => {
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

export async function getLegalPageBySlug(slug: string): Promise<LegalPageData | null> {
  try {
    const filePath = path.join(process.cwd(), 'migration', 'data', 'legal_pages.json');
    const pages = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as {
      title: string;
      slug: string;
      content_text: string;
      published_at: string;
    }[];
    const found = pages.find((p) => p.slug === slug);
    if (!found) return null;
    return {
      title: found.title.trim(),
      slug: found.slug,
      content_text: stripLegacyShortcodes(found.content_text),
      published_at: found.published_at,
    };
  } catch {
    return null;
  }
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

export async function getActiveCampaigns(
  placement: CampaignPlacement,
  options?: { categorySlug?: string; limit?: number }
): Promise<ActiveCampaignItem[]> {
  try {
    const supabase = getPublicSupabase();
    const nowIso = new Date().toISOString();

    const { data, error } = await supabase
      .from('featured_campaigns')
      .select(
        `
        id, placement, priority, starts_at, ends_at,
        listing:listings(
          id, title, slug, status, short_description, profession, practice_areas, service_mode,
          city, state, country, session_price, cover_image_url, featured, is_courtesy,
          entitlement_overrides,
          category:categories(name, slug),
          plan:plans(slug, entitlements)
        )
      `
      )
      .eq('placement', placement)
      .eq('active', true)
      .lte('starts_at', nowIso)
      .gte('ends_at', nowIso)
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) return [];

    type JoinedListingRow = {
      id: string;
      title: string;
      slug: string;
      status: string;
      short_description: string | null;
      profession: string | null;
      practice_areas: string[] | null;
      service_mode: string[] | null;
      city: string | null;
      state: string | null;
      country: string | null;
      session_price: string | null;
      cover_image_url: string | null;
      featured: boolean;
      is_courtesy: boolean;
      entitlement_overrides: Partial<PlanEntitlements> | null;
      category: { name: string; slug: string } | { name: string; slug: string }[] | null;
      plan:
        | { slug: string; entitlements: PlanEntitlements }
        | { slug: string; entitlements: PlanEntitlements }[]
        | null;
    };

    type JoinedRow = {
      id: string;
      placement: CampaignPlacement;
      priority: number;
      starts_at: string;
      ends_at: string;
      listing: JoinedListingRow | JoinedListingRow[] | null;
    };

    const catFilter = options?.categorySlug?.trim().toLowerCase() || null;
    const matched: { row: JoinedRow; listing: JoinedListingRow }[] = [];

    for (const raw of data as unknown as JoinedRow[]) {
      const lst = Array.isArray(raw.listing) ? raw.listing[0] : raw.listing;
      if (!lst || lst.status !== 'published') continue;
      const cat = Array.isArray(lst.category) ? lst.category[0] : lst.category;
      if (catFilter && cat?.slug?.toLowerCase() !== catFilter) continue;
      matched.push({ row: raw, listing: lst });
    }

    if (matched.length === 0) return [];

    const sliced = matched.slice(0, options?.limit ?? 2);
    const listingIds = sliced.map((m) => m.listing.id);
    const { data: revRows } = await supabase
      .from('reviews')
      .select('listing_id, rating')
      .eq('status', 'approved')
      .in('listing_id', listingIds);

    const revStats = new Map<string, { sum: number; count: number }>();
    for (const r of revRows ?? []) {
      const cur = revStats.get(r.listing_id) ?? { sum: 0, count: 0 };
      cur.sum += r.rating;
      cur.count += 1;
      revStats.set(r.listing_id, cur);
    }

    return sliced.map(({ row, listing }) => {
      const cat = Array.isArray(listing.category) ? listing.category[0] : listing.category;
      const plan = Array.isArray(listing.plan) ? listing.plan[0] : listing.plan;
      const ent = resolveListingEntitlements(
        plan as Pick<Plan, 'entitlements'> | null,
        listing.entitlement_overrides
      );
      const rs = revStats.get(listing.id);

      return {
        campaign_id: row.id,
        placement: row.placement,
        priority: row.priority,
        starts_at: row.starts_at,
        ends_at: row.ends_at,
        listing: {
          id: listing.id,
          title: listing.title,
          slug: listing.slug,
          short_description: listing.short_description,
          profession: listing.profession,
          practice_areas: listing.practice_areas ?? [],
          service_mode: listing.service_mode ?? [],
          city: listing.city,
          state: listing.state,
          country: listing.country ?? 'Brasil',
          session_price: listing.session_price,
          cover_image_url: listing.cover_image_url,
          featured: listing.featured,
          is_courtesy: listing.is_courtesy,
          category_slug: cat?.slug ?? null,
          category_name: cat?.name ?? null,
          plan_slug: plan?.slug ?? null,
          verified_badge: ent.verified_badge,
          search_boost: ent.search_boost,
          rating_avg: rs ? Number((rs.sum / rs.count).toFixed(1)) : null,
          reviews_count: rs?.count ?? 0,
        },
      };
    });
  } catch {
    return [];
  }
}

export async function logSearchQuery(params: {
  query?: string;
  categorySlug?: string;
  city?: string;
  serviceMode?: string;
  resultsCount: number;
}): Promise<void> {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return;
    }
    const admin = createAdminClient();
    const queryText = params.query?.trim().slice(0, 200) || null;
    const categorySlug = params.categorySlug?.trim().slice(0, 100) || null;
    const city = params.city?.trim().slice(0, 100) || null;
    const serviceMode = params.serviceMode?.trim().slice(0, 40) || null;

    if (!queryText && !categorySlug && !city && !serviceMode) return;

    await admin.from('search_queries').insert({
      query_text: queryText,
      category_slug: categorySlug,
      city,
      service_mode: serviceMode,
      results_count: Math.max(0, params.resultsCount),
    });
  } catch {
    // Telemetry should never interrupt search rendering
  }
}
