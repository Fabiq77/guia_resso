export type UserRole = 'admin' | 'advertiser';

export type ListingStatus =
  | 'draft'
  | 'pending_review'
  | 'changes_requested'
  | 'approved_awaiting_payment'
  | 'published'
  | 'paused'
  | 'expired'
  | 'rejected';

export type BillingMode =
  | 'recurring_preapproval'
  | 'one_time_pix'
  | 'one_time_card'
  | 'courtesy';

export type SubscriptionStatus =
  | 'pending'
  | 'authorized'
  | 'paused'
  | 'cancelled'
  | 'expired';

export type ReviewStatus =
  | 'pending_verification'
  | 'pending_moderation'
  | 'approved'
  | 'rejected';

export type CampaignPlacement = 'home_top' | 'category_banner' | 'search_top';

export type AnalyticsEventType =
  | 'listing_view'
  | 'whatsapp_click'
  | 'phone_click'
  | 'website_click'
  | 'instagram_click'
  | 'coupon_click'
  | 'ad_impression'
  | 'ad_click';

export interface CategoryFieldDef {
  key: string;
  label: string;
  type: 'text' | 'url' | 'boolean' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: string[];
}

export interface PlanEntitlements {
  max_photos: number;
  allow_video: boolean;
  max_videos: number;
  allow_coupons: boolean;
  max_coupons: number;
  allow_reviews: boolean;
  verified_badge: 'standard' | 'verified' | 'premium';
  search_boost: number;
  allow_ads: boolean;
  analytics_level: 'basic' | 'full';
}

export interface Profile {
  id: string;
  auth_user_id: string | null;
  role: UserRole;
  full_name: string;
  slug: string;
  bio: string | null;
  avatar_url: string | null;
  whatsapp: string | null;
  phone: string | null;
  instagram_url: string | null;
  website_url: string | null;
  session_price: string | null;
  legacy_wp_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  seo_title: string | null;
  seo_description: string | null;
  icon: string | null;
  field_schema: CategoryFieldDef[];
  sort_order: number;
  active: boolean;
  created_at: string;
}

export interface Plan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price_monthly_cents: number;
  price_quarterly_cents: number | null;
  price_yearly_cents: number | null;
  mp_preapproval_plan_id: string | null;
  entitlements: PlanEntitlements;
  highlighted: boolean;
  sort_order: number;
  active: boolean;
  created_at: string;
}

export interface Listing {
  id: string;
  profile_id: string;
  category_id: string | null;
  plan_id: string | null;
  title: string;
  slug: string;
  status: ListingStatus;
  review_notes: string | null;
  is_courtesy: boolean;
  courtesy_until: string | null;
  entitlement_overrides: Partial<PlanEntitlements>;
  short_description: string | null;
  description: string | null;
  profession: string | null;
  practice_areas: string[];
  service_mode: string[];
  country: string;
  state: string | null;
  city: string | null;
  neighborhood: string | null;
  business_hours: Record<string, string>;
  segment_fields: Record<string, string | boolean>;
  whatsapp: string | null;
  phone: string | null;
  public_email: string | null;
  instagram_url: string | null;
  website_url: string | null;
  session_price: string | null;
  cover_image_url: string | null;
  gallery_urls: string[];
  video_urls: string[];
  featured: boolean;
  quality_score: number;
  legacy_wp_id: number | null;
  published_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content_markdown: string;
  cover_image_url: string | null;
  category: string | null;
  tags: string[];
  seo_title: string | null;
  seo_description: string | null;
  status: 'draft' | 'published';
  legacy_wp_id: number | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}
