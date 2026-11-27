import 'server-only';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Category, Listing, Plan } from '@/types/database';

export async function getAdvertiserWorkspace(profileId: string) {
  const admin = createAdminClient();

  const [{ data: categories }, { data: plans }, { data: listing }] = await Promise.all([
    admin.from('categories').select('*').eq('active', true).order('sort_order'),
    admin.from('plans').select('*').eq('active', true).order('sort_order'),
    admin
      .from('listings')
      .select('*, plan:plans(*), category:categories(*)')
      .eq('profile_id', profileId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const typedListing = listing as
    | (Listing & { plan: Plan | null; category: Category | null })
    | null;
  const typedPlans = (plans ?? []) as Plan[];
  const typedCategories = (categories ?? []) as Category[];

  const activePlan =
    typedListing?.plan ?? typedPlans.find((p) => p.slug === 'essencial') ?? typedPlans[0] ?? null;
  const entitlements = resolveListingEntitlements(
    activePlan,
    typedListing?.entitlement_overrides ?? null
  );

  const analyticsSummary = {
    views30d: 0,
    whatsapp30d: 0,
    social30d: 0,
    coupons30d: 0,
    adImpressions30d: 0,
    adClicks30d: 0,
  };

  if (typedListing) {
    const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data: events } = await admin
      .from('analytics_events')
      .select('event_type')
      .eq('listing_id', typedListing.id)
      .gte('created_at', since30);

    for (const ev of events ?? []) {
      if (ev.event_type === 'listing_view') analyticsSummary.views30d++;
      else if (ev.event_type === 'whatsapp_click') analyticsSummary.whatsapp30d++;
      else if (
        ev.event_type === 'instagram_click' ||
        ev.event_type === 'website_click' ||
        ev.event_type === 'phone_click'
      ) {
        analyticsSummary.social30d++;
      } else if (ev.event_type === 'coupon_click') analyticsSummary.coupons30d++;
      else if (ev.event_type === 'ad_impression') analyticsSummary.adImpressions30d++;
      else if (ev.event_type === 'ad_click') analyticsSummary.adClicks30d++;
    }
  }

  return {
    categories: typedCategories,
    plans: typedPlans,
    listing: typedListing,
    activePlan,
    entitlements,
    analyticsSummary,
  };
}
