import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import type { AnalyticsEventType } from '@/types/database';

export interface AdvertiserMetricsData {
  days: 7 | 30 | 90;
  current: {
    views: number;
    whatsapp: number;
    phone: number;
    instagram: number;
    website: number;
    coupons: number;
    bookingClicks: number;
    bookingsCreated: number;
    leads: number;
    totalActions: number;
    conversionRate: number;
    adImpressions: number;
    adClicks: number;
    adCtr: number;
  };
  deltas: {
    viewsPct: number | null;
    whatsappPct: number | null;
    actionsPct: number | null;
    bookingsPct: number | null;
  };
  dailySeries: {
    date: string;
    label: string;
    views: number;
    conversions: number;
  }[];
  origins: {
    bucket: string;
    label: string;
    count: number;
    pct: number;
  }[];
  campaigns: {
    id: string;
    placement: string;
    active: boolean;
    startsAt: string;
    endsAt: string;
    impressions: number;
    clicks: number;
    ctr: number;
  }[];
}

function calcDeltaPct(curr: number, prev: number): number | null {
  if (prev === 0) return curr > 0 ? 100 : null;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

function classifyOrigin(raw: string | null): { bucket: string; label: string } {
  if (!raw || raw === 'direct' || raw.startsWith('/profissional/')) {
    return { bucket: 'direct', label: 'Acesso direto / Link compartilhado' };
  }
  if (raw === '/' || raw.startsWith('/?')) {
    return { bucket: 'home', label: 'Home do Guia' };
  }
  if (raw.startsWith('/ache-aqui')) {
    return { bucket: 'search', label: 'Busca (/ache-aqui)' };
  }
  if (raw.startsWith('/categoria/')) {
    return { bucket: 'category', label: 'Páginas de Categoria / Cidade' };
  }
  if (raw.startsWith('/blog')) {
    return { bucket: 'blog', label: 'Artigos do Blog' };
  }
  if (raw.startsWith('/cupons')) {
    return { bucket: 'coupons', label: 'Vitrine de Cupons' };
  }
  if (raw.startsWith('utm:')) {
    return { bucket: raw, label: `Campanha (${raw.slice(4)})` };
  }
  if (raw.startsWith('ext:')) {
    return { bucket: 'external', label: `Externo (${raw.slice(4)})` };
  }
  return { bucket: 'internal', label: 'Outras páginas internas' };
}

export async function getAdvertiserMetrics(
  listingId: string,
  days: 7 | 30 | 90
): Promise<AdvertiserMetricsData> {
  const admin = createAdminClient();
  const now = new Date();
  const currStartMs = now.getTime() - days * 86400_000;
  const prevStartMs = now.getTime() - days * 2 * 86400_000;

  const [{ data: events }, { data: campaigns }] = await Promise.all([
    admin
      .from('analytics_events')
      .select('event_type, campaign_id, referrer_path, created_at')
      .eq('listing_id', listingId)
      .gte('created_at', new Date(prevStartMs).toISOString())
      .order('created_at', { ascending: true }),
    admin
      .from('featured_campaigns')
      .select('id, placement, active, starts_at, ends_at')
      .eq('listing_id', listingId)
      .order('created_at', { ascending: false }),
  ]);

  const current = {
    views: 0,
    whatsapp: 0,
    phone: 0,
    instagram: 0,
    website: 0,
    coupons: 0,
    bookingClicks: 0,
    bookingsCreated: 0,
    leads: 0,
    totalActions: 0,
    conversionRate: 0,
    adImpressions: 0,
    adClicks: 0,
    adCtr: 0,
  };

  const previous = {
    views: 0,
    whatsapp: 0,
    actions: 0,
    bookings: 0,
  };

  const dayMap = new Map<string, { date: string; label: string; views: number; conversions: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400_000);
    const iso = d.toISOString().slice(0, 10);
    dayMap.set(iso, {
      date: iso,
      label: `${iso.slice(8, 10)}/${iso.slice(5, 7)}`,
      views: 0,
      conversions: 0,
    });
  }

  const originCounts = new Map<string, { bucket: string; label: string; count: number }>();
  const campaignAgg = new Map<string, { impressions: number; clicks: number }>();

  for (const ev of events ?? []) {
    const ts = new Date(ev.created_at).getTime();
    const type = ev.event_type as AnalyticsEventType;
    const isAction =
      type === 'whatsapp_click' ||
      type === 'phone_click' ||
      type === 'instagram_click' ||
      type === 'website_click' ||
      type === 'coupon_click' ||
      type === 'booking_click' ||
      type === 'booking_created' ||
      type === 'lead_submit';

    if (ts < currStartMs) {
      if (type === 'listing_view') previous.views++;
      if (type === 'whatsapp_click') previous.whatsapp++;
      if (isAction) previous.actions++;
      if (type === 'booking_created') previous.bookings++;
      continue;
    }

    const dayBucket = dayMap.get(ev.created_at.slice(0, 10));

    if (type === 'listing_view') {
      current.views++;
      if (dayBucket) dayBucket.views++;
      const orig = classifyOrigin(ev.referrer_path);
      const curOrig = originCounts.get(orig.bucket);
      if (curOrig) curOrig.count++;
      else originCounts.set(orig.bucket, { ...orig, count: 1 });
    } else if (type === 'whatsapp_click') current.whatsapp++;
    else if (type === 'phone_click') current.phone++;
    else if (type === 'instagram_click') current.instagram++;
    else if (type === 'website_click') current.website++;
    else if (type === 'coupon_click') current.coupons++;
    else if (type === 'booking_click') current.bookingClicks++;
    else if (type === 'booking_created') current.bookingsCreated++;
    else if (type === 'lead_submit') current.leads++;
    else if (type === 'ad_impression') current.adImpressions++;
    else if (type === 'ad_click') current.adClicks++;

    if (isAction) {
      current.totalActions++;
      if (dayBucket) dayBucket.conversions++;
    }

    if (ev.campaign_id && (type === 'ad_impression' || type === 'ad_click')) {
      const ca = campaignAgg.get(ev.campaign_id) ?? { impressions: 0, clicks: 0 };
      if (type === 'ad_impression') ca.impressions++;
      else ca.clicks++;
      campaignAgg.set(ev.campaign_id, ca);
    }
  }

  current.conversionRate =
    current.views > 0
      ? Number(((current.totalActions / current.views) * 100).toFixed(1))
      : 0;
  current.adCtr =
    current.adImpressions > 0
      ? Number(((current.adClicks / current.adImpressions) * 100).toFixed(2))
      : 0;

  const totalOrigins = Array.from(originCounts.values()).reduce((s, o) => s + o.count, 0);
  const origins = Array.from(originCounts.values())
    .map((o) => ({
      ...o,
      pct: totalOrigins > 0 ? Math.round((o.count / totalOrigins) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const campaignList = (campaigns ?? []).map((c) => {
    const agg = campaignAgg.get(c.id) ?? { impressions: 0, clicks: 0 };
    return {
      id: c.id,
      placement: c.placement,
      active: c.active,
      startsAt: c.starts_at,
      endsAt: c.ends_at,
      impressions: agg.impressions,
      clicks: agg.clicks,
      ctr:
        agg.impressions > 0
          ? Number(((agg.clicks / agg.impressions) * 100).toFixed(2))
          : 0,
    };
  });

  return {
    days,
    current,
    deltas: {
      viewsPct: calcDeltaPct(current.views, previous.views),
      whatsappPct: calcDeltaPct(current.whatsapp, previous.whatsapp),
      actionsPct: calcDeltaPct(current.totalActions, previous.actions),
      bookingsPct: calcDeltaPct(current.bookingsCreated, previous.bookings),
    },
    dailySeries: Array.from(dayMap.values()),
    origins,
    campaigns: campaignList,
  };
}
