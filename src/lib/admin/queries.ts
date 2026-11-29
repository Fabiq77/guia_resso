import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import type {
  AnalyticsEventType,
  BlogPost,
  CampaignPlacement,
  Category,
  CategoryFieldDef,
  Listing,
  ListingStatus,
  ListingVerification,
  Plan,
  PlanEntitlements,
  ReviewStatus,
} from '@/types/database';

export interface AdminNavCounts {
  pendingListings: number;
  pendingReviews: number;
  recentMessages: number;
}

export async function getAdminNavCounts(): Promise<AdminNavCounts> {
  const admin = createAdminClient();
  const sevenDaysAgo = new Date(Date.now() - 7 * 86400_000).toISOString();

  const [
    { count: pendingListings },
    { count: pendingReviews },
    { count: recentMessages },
  ] = await Promise.all([
    admin
      .from('listings')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending_review'),
    admin
      .from('reviews')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending_moderation'),
    admin
      .from('contact_submissions')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', sevenDaysAgo),
  ]);

  return {
    pendingListings: pendingListings ?? 0,
    pendingReviews: pendingReviews ?? 0,
    recentMessages: recentMessages ?? 0,
  };
}

export interface AdminAnalyticsData {
  days: 7 | 30 | 90;
  funnel: Record<ListingStatus, number> & {
    totalListings: number;
    courtesyActiveCount: number;
  };
  revenue: {
    totalAuthorizedCents: number;
    periodAuthorizedCents: number;
    activePaidSubscriptions: number;
    expiringSoon: {
      id: string;
      listingId: string;
      listingTitle: string;
      listingSlug: string;
      expiresAt: string;
      kind: 'subscription' | 'courtesy';
    }[];
  };
  events: {
    listing_view: number;
    whatsapp_click: number;
    social_clicks: number;
    coupon_click: number;
    ad_impression: number;
    ad_click: number;
    whatsappConversionRate: number;
    adCtr: number;
  };
  dailySeries: {
    date: string;
    label: string;
    views: number;
    whatsapp: number;
    adImpressions: number;
    adClicks: number;
  }[];
  topListings: {
    id: string;
    title: string;
    slug: string;
    categoryName: string;
    views: number;
    whatsapp: number;
    social: number;
    coupons: number;
    convRate: number;
  }[];
  topCategories: {
    id: string;
    name: string;
    slug: string;
    publishedCount: number;
    views: number;
    whatsapp: number;
  }[];
  zeroResultSearches: {
    key: string;
    queryText: string | null;
    categorySlug: string | null;
    city: string | null;
    count: number;
    lastSeen: string;
  }[];
  topSearches: {
    queryText: string;
    count: number;
    avgResults: number;
  }[];
  bookingsCount: number;
  leadsCount: number;
}

export async function getAdminAnalyticsData(days: 7 | 30 | 90): Promise<AdminAnalyticsData> {
  const admin = createAdminClient();
  const now = new Date();
  const nowIso = now.toISOString();
  const sinceIso = new Date(now.getTime() - days * 86400_000).toISOString();
  const in7DaysIso = new Date(now.getTime() + 7 * 86400_000).toISOString();

  const [
    { data: listings },
    { data: categories },
    { data: subscriptions },
    { data: events },
    { data: searches },
    { count: bookingsCount },
    { count: leadsCount },
  ] = await Promise.all([
    admin
      .from('listings')
      .select('id, title, slug, status, is_courtesy, courtesy_until, category_id, featured, created_at'),
    admin.from('categories').select('id, name, slug').order('sort_order'),
    admin
      .from('subscriptions')
      .select('id, listing_id, plan_id, billing_mode, status, amount_cents, current_period_end, created_at'),
    admin
      .from('analytics_events')
      .select('listing_id, campaign_id, event_type, created_at')
      .gte('created_at', sinceIso),
    admin
      .from('search_queries')
      .select('query_text, category_slug, city, service_mode, results_count, created_at')
      .gte('created_at', sinceIso),
    admin
      .from('bookings')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', sinceIso),
    admin
      .from('contact_submissions')
      .select('id', { count: 'exact', head: true })
      .gte('created_at', sinceIso),
  ]);

  const funnelCounts: Record<ListingStatus, number> = {
    draft: 0,
    pending_review: 0,
    changes_requested: 0,
    approved_awaiting_payment: 0,
    published: 0,
    paused: 0,
    expired: 0,
    rejected: 0,
  };

  let courtesyActiveCount = 0;
  const listingById = new Map<
    string,
    { id: string; title: string; slug: string; category_id: string | null; status: string }
  >();
  const categoryById = new Map<string, { id: string; name: string; slug: string }>();

  for (const c of categories ?? []) {
    categoryById.set(c.id, c);
  }

  const expiringSoon: AdminAnalyticsData['revenue']['expiringSoon'] = [];

  for (const l of listings ?? []) {
    const st = l.status as ListingStatus;
    if (st in funnelCounts) funnelCounts[st]++;
    if (st === 'published' && l.is_courtesy) courtesyActiveCount++;
    listingById.set(l.id, l);

    if (
      st === 'published' &&
      l.is_courtesy &&
      l.courtesy_until &&
      l.courtesy_until >= nowIso &&
      l.courtesy_until <= in7DaysIso
    ) {
      expiringSoon.push({
        id: `courtesy-${l.id}`,
        listingId: l.id,
        listingTitle: l.title,
        listingSlug: l.slug,
        expiresAt: l.courtesy_until,
        kind: 'courtesy',
      });
    }
  }

  let totalAuthorizedCents = 0;
  let periodAuthorizedCents = 0;
  let activePaidSubscriptions = 0;

  for (const s of subscriptions ?? []) {
    if (s.status === 'authorized' && s.billing_mode !== 'courtesy') {
      totalAuthorizedCents += s.amount_cents ?? 0;
      activePaidSubscriptions++;
      if (s.created_at >= sinceIso) {
        periodAuthorizedCents += s.amount_cents ?? 0;
      }
      if (
        s.current_period_end &&
        s.current_period_end >= nowIso &&
        s.current_period_end <= in7DaysIso
      ) {
        const lst = listingById.get(s.listing_id);
        if (lst) {
          expiringSoon.push({
            id: s.id,
            listingId: lst.id,
            listingTitle: lst.title,
            listingSlug: lst.slug,
            expiresAt: s.current_period_end,
            kind: 'subscription',
          });
        }
      }
    }
  }

  expiringSoon.sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));

  // Build daily buckets
  const dayMap = new Map<
    string,
    { date: string; label: string; views: number; whatsapp: number; adImpressions: number; adClicks: number }
  >();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400_000);
    const isoDate = d.toISOString().slice(0, 10);
    const label = `${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}`;
    dayMap.set(isoDate, { date: isoDate, label, views: 0, whatsapp: 0, adImpressions: 0, adClicks: 0 });
  }

  const eventTotals = {
    listing_view: 0,
    whatsapp_click: 0,
    social_clicks: 0,
    coupon_click: 0,
    ad_impression: 0,
    ad_click: 0,
  };

  const perListing = new Map<
    string,
    { views: number; whatsapp: number; social: number; coupons: number }
  >();
  const perCategory = new Map<string, { views: number; whatsapp: number }>();

  for (const ev of events ?? []) {
    const type = ev.event_type as AnalyticsEventType;
    const dayKey = ev.created_at.slice(0, 10);
    const dayBucket = dayMap.get(dayKey);

    if (type === 'listing_view') {
      eventTotals.listing_view++;
      if (dayBucket) dayBucket.views++;
    } else if (type === 'whatsapp_click') {
      eventTotals.whatsapp_click++;
      if (dayBucket) dayBucket.whatsapp++;
    } else if (type === 'phone_click' || type === 'website_click' || type === 'instagram_click') {
      eventTotals.social_clicks++;
    } else if (type === 'coupon_click') {
      eventTotals.coupon_click++;
    } else if (type === 'ad_impression') {
      eventTotals.ad_impression++;
      if (dayBucket) dayBucket.adImpressions++;
    } else if (type === 'ad_click') {
      eventTotals.ad_click++;
      if (dayBucket) dayBucket.adClicks++;
    }

    if (ev.listing_id) {
      const lstAgg = perListing.get(ev.listing_id) ?? {
        views: 0,
        whatsapp: 0,
        social: 0,
        coupons: 0,
      };
      if (type === 'listing_view') lstAgg.views++;
      else if (type === 'whatsapp_click') lstAgg.whatsapp++;
      else if (type === 'phone_click' || type === 'website_click' || type === 'instagram_click') {
        lstAgg.social++;
      } else if (type === 'coupon_click') lstAgg.coupons++;
      perListing.set(ev.listing_id, lstAgg);

      const lst = listingById.get(ev.listing_id);
      if (lst?.category_id) {
        const catAgg = perCategory.get(lst.category_id) ?? { views: 0, whatsapp: 0 };
        if (type === 'listing_view') catAgg.views++;
        else if (type === 'whatsapp_click') catAgg.whatsapp++;
        perCategory.set(lst.category_id, catAgg);
      }
    }
  }

  const topListings = Array.from(perListing.entries())
    .map(([listingId, agg]) => {
      const lst = listingById.get(listingId);
      if (!lst) return null;
      const cat = lst.category_id ? categoryById.get(lst.category_id) : null;
      return {
        id: lst.id,
        title: lst.title,
        slug: lst.slug,
        categoryName: cat?.name ?? 'Sem categoria',
        views: agg.views,
        whatsapp: agg.whatsapp,
        social: agg.social,
        coupons: agg.coupons,
        convRate: agg.views > 0 ? Number(((agg.whatsapp / agg.views) * 100).toFixed(1)) : 0,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => b.whatsapp - a.whatsapp || b.views - a.views)
    .slice(0, 10);

  const publishedPerCategory = new Map<string, number>();
  for (const l of listings ?? []) {
    if (l.status === 'published' && l.category_id) {
      publishedPerCategory.set(l.category_id, (publishedPerCategory.get(l.category_id) ?? 0) + 1);
    }
  }

  const topCategories = (categories ?? [])
    .map((c) => {
      const agg = perCategory.get(c.id) ?? { views: 0, whatsapp: 0 };
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        publishedCount: publishedPerCategory.get(c.id) ?? 0,
        views: agg.views,
        whatsapp: agg.whatsapp,
      };
    })
    .sort((a, b) => b.whatsapp - a.whatsapp || b.views - a.views || b.publishedCount - a.publishedCount);

  // Search intelligence
  const zeroMap = new Map<
    string,
    {
      key: string;
      queryText: string | null;
      categorySlug: string | null;
      city: string | null;
      count: number;
      lastSeen: string;
    }
  >();
  const topSearchMap = new Map<string, { queryText: string; count: number; sumResults: number }>();

  for (const sq of searches ?? []) {
    const normQ = sq.query_text?.trim().toLowerCase() || null;
    const normCat = sq.category_slug?.trim().toLowerCase() || null;
    const normCity = sq.city?.trim().toLowerCase() || null;

    if (sq.results_count === 0) {
      const key = `${normQ ?? ''}|${normCat ?? ''}|${normCity ?? ''}`;
      const existing = zeroMap.get(key);
      if (existing) {
        existing.count++;
        if (sq.created_at > existing.lastSeen) existing.lastSeen = sq.created_at;
      } else {
        zeroMap.set(key, {
          key,
          queryText: sq.query_text?.trim() || null,
          categorySlug: sq.category_slug?.trim() || null,
          city: sq.city?.trim() || null,
          count: 1,
          lastSeen: sq.created_at,
        });
      }
    }

    if (normQ) {
      const cur = topSearchMap.get(normQ);
      if (cur) {
        cur.count++;
        cur.sumResults += sq.results_count;
      } else {
        topSearchMap.set(normQ, {
          queryText: sq.query_text!.trim(),
          count: 1,
          sumResults: sq.results_count,
        });
      }
    }
  }

  const zeroResultSearches = Array.from(zeroMap.values())
    .sort((a, b) => b.count - a.count || b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, 15);

  const topSearches = Array.from(topSearchMap.values())
    .map((s) => ({
      queryText: s.queryText,
      count: s.count,
      avgResults: Number((s.sumResults / s.count).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    days,
    funnel: {
      ...funnelCounts,
      totalListings: listings?.length ?? 0,
      courtesyActiveCount,
    },
    revenue: {
      totalAuthorizedCents,
      periodAuthorizedCents,
      activePaidSubscriptions,
      expiringSoon,
    },
    events: {
      ...eventTotals,
      whatsappConversionRate:
        eventTotals.listing_view > 0
          ? Number(((eventTotals.whatsapp_click / eventTotals.listing_view) * 100).toFixed(1))
          : 0,
      adCtr:
        eventTotals.ad_impression > 0
          ? Number(((eventTotals.ad_click / eventTotals.ad_impression) * 100).toFixed(2))
          : 0,
    },
    dailySeries: Array.from(dayMap.values()),
    topListings,
    topCategories,
    zeroResultSearches,
    topSearches,
    bookingsCount: bookingsCount ?? 0,
    leadsCount: leadsCount ?? 0,
  };
}

export interface AdminListingItem extends Listing {
  profile: { id: string; full_name: string; slug: string } | null;
  category: {
    id: string;
    name: string;
    slug: string;
    field_schema?: CategoryFieldDef[];
  } | null;
  plan: { id: string; name: string; slug: string; entitlements: PlanEntitlements } | null;
  verification: ListingVerification | null;
}

export async function getAdminListingsData(): Promise<{
  listings: AdminListingItem[];
  categories: Category[];
  plans: Plan[];
}> {
  const admin = createAdminClient();
  const [{ data: listings }, { data: categories }, { data: plans }, { data: verifs }] =
    await Promise.all([
      admin
        .from('listings')
        .select(
          `
          *,
          profile:profiles(id, full_name, slug),
          category:categories(id, name, slug, field_schema),
          plan:plans(id, name, slug, entitlements)
        `
        )
        .order('updated_at', { ascending: false }),
      admin.from('categories').select('*').order('sort_order').order('name'),
      admin.from('plans').select('*').order('sort_order').order('price_monthly_cents'),
      admin.from('listing_verifications').select('*'),
    ]);

  const verifMap = new Map<string, ListingVerification>();
  for (const v of (verifs ?? []) as ListingVerification[]) {
    verifMap.set(v.listing_id, v);
  }

  const normalized = ((listings ?? []) as unknown as AdminListingItem[]).map((l) => ({
    ...l,
    profile: Array.isArray(l.profile) ? (l.profile[0] ?? null) : l.profile,
    category: Array.isArray(l.category) ? (l.category[0] ?? null) : l.category,
    plan: Array.isArray(l.plan) ? (l.plan[0] ?? null) : l.plan,
    verification: verifMap.get(l.id) ?? null,
  }));

  return {
    listings: normalized,
    categories: (categories ?? []) as Category[],
    plans: (plans ?? []) as Plan[],
  };
}

export async function getAdminCategoriesData(): Promise<
  (Category & { listings_count: number })[]
> {
  const admin = createAdminClient();
  const [{ data: cats }, { data: rows }] = await Promise.all([
    admin.from('categories').select('*').order('sort_order').order('name'),
    admin.from('listings').select('category_id'),
  ]);

  const counts = new Map<string, number>();
  for (const r of rows ?? []) {
    if (r.category_id) counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1);
  }

  return ((cats ?? []) as Category[]).map((c) => ({
    ...c,
    listings_count: counts.get(c.id) ?? 0,
  }));
}

export async function getAdminPlansData(): Promise<(Plan & { listings_count: number })[]> {
  const admin = createAdminClient();
  const [{ data: plans }, { data: rows }] = await Promise.all([
    admin.from('plans').select('*').order('sort_order').order('price_monthly_cents'),
    admin.from('listings').select('plan_id'),
  ]);

  const counts = new Map<string, number>();
  for (const r of rows ?? []) {
    if (r.plan_id) counts.set(r.plan_id, (counts.get(r.plan_id) ?? 0) + 1);
  }

  return ((plans ?? []) as Plan[]).map((p) => ({
    ...p,
    listings_count: counts.get(p.id) ?? 0,
  }));
}

export interface AdminReviewItem {
  id: string;
  listing_id: string;
  reviewer_name: string;
  reviewer_email: string;
  rating: number;
  comment: string;
  email_verified: boolean;
  status: ReviewStatus;
  owner_reply: string | null;
  created_at: string;
  listing: { id: string; title: string; slug: string } | null;
}

export async function getAdminReviewsData(): Promise<AdminReviewItem[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('reviews')
    .select(
      'id, listing_id, reviewer_name, reviewer_email, rating, comment, email_verified, status, owner_reply, created_at, listing:listings(id, title, slug)'
    )
    .order('created_at', { ascending: false });

  return ((data ?? []) as unknown as AdminReviewItem[]).map((r) => ({
    ...r,
    listing: Array.isArray(r.listing) ? (r.listing[0] ?? null) : r.listing,
  }));
}

export interface AdminCampaignItem {
  id: string;
  listing_id: string;
  placement: CampaignPlacement;
  priority: number;
  starts_at: string;
  ends_at: string;
  active: boolean;
  created_at: string;
  impressions: number;
  clicks: number;
  ctr: number;
  listing: {
    id: string;
    title: string;
    slug: string;
    status: string;
    category_name: string | null;
  } | null;
}

export interface AdminListingOption {
  id: string;
  title: string;
  slug: string;
  category_name: string | null;
  allow_ads: boolean;
}

export async function getAdminCampaignsData(): Promise<{
  campaigns: AdminCampaignItem[];
  publishedListings: AdminListingOption[];
}> {
  const admin = createAdminClient();
  const [{ data: campaigns }, { data: events }, { data: published }] = await Promise.all([
    admin
      .from('featured_campaigns')
      .select(
        'id, listing_id, placement, priority, starts_at, ends_at, active, created_at, listing:listings(id, title, slug, status, category:categories(name))'
      )
      .order('created_at', { ascending: false }),
    admin
      .from('analytics_events')
      .select('campaign_id, event_type')
      .in('event_type', ['ad_impression', 'ad_click'])
      .not('campaign_id', 'is', null),
    admin
      .from('listings')
      .select('id, title, slug, entitlement_overrides, category:categories(name), plan:plans(entitlements)')
      .eq('status', 'published')
      .order('title'),
  ]);

  const metricsMap = new Map<string, { impressions: number; clicks: number }>();
  for (const ev of events ?? []) {
    if (!ev.campaign_id) continue;
    const cur = metricsMap.get(ev.campaign_id) ?? { impressions: 0, clicks: 0 };
    if (ev.event_type === 'ad_impression') cur.impressions++;
    else if (ev.event_type === 'ad_click') cur.clicks++;
    metricsMap.set(ev.campaign_id, cur);
  }

  const normalizedCampaigns: AdminCampaignItem[] = (campaigns ?? []).map((raw) => {
    const lstRaw = Array.isArray(raw.listing) ? raw.listing[0] : raw.listing;
    const catRaw = lstRaw
      ? Array.isArray(lstRaw.category)
        ? lstRaw.category[0]
        : lstRaw.category
      : null;
    const m = metricsMap.get(raw.id) ?? { impressions: 0, clicks: 0 };

    return {
      id: raw.id,
      listing_id: raw.listing_id,
      placement: raw.placement as CampaignPlacement,
      priority: raw.priority,
      starts_at: raw.starts_at,
      ends_at: raw.ends_at,
      active: raw.active,
      created_at: raw.created_at,
      impressions: m.impressions,
      clicks: m.clicks,
      ctr: m.impressions > 0 ? Number(((m.clicks / m.impressions) * 100).toFixed(2)) : 0,
      listing: lstRaw
        ? {
            id: lstRaw.id,
            title: lstRaw.title,
            slug: lstRaw.slug,
            status: lstRaw.status,
            category_name: catRaw?.name ?? null,
          }
        : null,
    };
  });

  const publishedListings: AdminListingOption[] = (published ?? []).map((raw) => {
    const cat = Array.isArray(raw.category) ? raw.category[0] : raw.category;
    const plan = Array.isArray(raw.plan) ? raw.plan[0] : raw.plan;
    const overrides = (raw.entitlement_overrides ?? {}) as Partial<PlanEntitlements>;
    const planEnt = (plan?.entitlements ?? {}) as Partial<PlanEntitlements>;
    const allowAds = Boolean(overrides.allow_ads ?? planEnt.allow_ads ?? false);

    return {
      id: raw.id,
      title: raw.title,
      slug: raw.slug,
      category_name: cat?.name ?? null,
      allow_ads: allowAds,
    };
  });

  return { campaigns: normalizedCampaigns, publishedListings };
}

export async function getAdminBlogPostsData(): Promise<BlogPost[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('blog_posts')
    .select('*')
    .order('updated_at', { ascending: false });
  return (data ?? []) as BlogPost[];
}

export interface AdminCouponItem {
  id: string;
  listing_id: string | null;
  title: string;
  code: string | null;
  description: string | null;
  discount_label: string | null;
  external_url: string | null;
  expires_at: string | null;
  active: boolean;
  created_at: string;
  listing: { id: string; title: string; slug: string } | null;
}

export async function getAdminCouponsData(): Promise<{
  coupons: AdminCouponItem[];
  listings: { id: string; title: string; slug: string }[];
}> {
  const admin = createAdminClient();
  const [{ data: coupons }, { data: listings }] = await Promise.all([
    admin
      .from('coupons')
      .select('*, listing:listings(id, title, slug)')
      .order('created_at', { ascending: false }),
    admin.from('listings').select('id, title, slug').order('title'),
  ]);

  const normalized = ((coupons ?? []) as unknown as AdminCouponItem[]).map((c) => ({
    ...c,
    listing: Array.isArray(c.listing) ? (c.listing[0] ?? null) : c.listing,
  }));

  return {
    coupons: normalized,
    listings: (listings ?? []) as { id: string; title: string; slug: string }[],
  };
}

export interface AdminMessageItem {
  id: string;
  form_type: 'contact' | 'listing_inquiry' | 'advertiser_lead';
  listing_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  created_at: string;
  listing: { id: string; title: string; slug: string } | null;
}

export async function getAdminMessagesData(): Promise<AdminMessageItem[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('contact_submissions')
    .select('*, listing:listings(id, title, slug)')
    .order('created_at', { ascending: false });

  return ((data ?? []) as unknown as AdminMessageItem[]).map((m) => ({
    ...m,
    listing: Array.isArray(m.listing) ? (m.listing[0] ?? null) : m.listing,
  }));
}
