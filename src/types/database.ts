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
  | 'ad_click'
  | 'booking_click'
  | 'booking_created'
  | 'lead_submit';

export type MinisiteTemplate =
  | 'spotlight_mosaic'
  | 'editorial_authority'
  | 'vitrine_showcase';

export interface CategoryThemePalette {
  hero_bg: string;
  accent: string;
  soft_bg: string;
  border_tint: string;
}

export interface MinisiteServiceItem {
  name: string;
  price?: string;
  duration?: string;
  description?: string;
}

export interface MinisiteFaqItem {
  question: string;
  answer: string;
}

export interface MinisiteConfig {
  tagline?: string;
  cta_label?: string;
  address_line?: string;
  highlights?: string[];
  services?: MinisiteServiceItem[];
  faqs?: MinisiteFaqItem[];
  payment_methods?: string[];
  show_hours?: boolean;
}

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
  allow_booking: boolean;
  allowed_templates: MinisiteTemplate[];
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
  theme_palette?: Partial<CategoryThemePalette>;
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
  minisite_template: MinisiteTemplate;
  minisite_config: MinisiteConfig;
  terms_accepted_at: string | null;
  legacy_wp_id: number | null;
  published_at: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListingVerification {
  listing_id: string;
  document_type: 'cpf' | 'cnpj' | null;
  document_number: string | null;
  registry_code: string | null;
  reviewer_message: string | null;
  submitted_at: string | null;
  updated_at: string;
}

export type WeekdayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface WeeklyAvailabilityDay {
  enabled: boolean;
  start: string;
  end: string;
  break_start?: string;
  break_end?: string;
}

export interface BookingServiceOption {
  name: string;
  duration_minutes?: number;
  price?: string;
  mode?: 'presencial' | 'online' | 'ambos';
}

export interface BookingSettings {
  listing_id: string;
  enabled: boolean;
  mode: 'native' | 'external_link';
  external_url: string | null;
  slot_duration_minutes: number;
  buffer_minutes: number;
  min_notice_hours: number;
  max_advance_days: number;
  timezone: string;
  weekly_availability: Partial<Record<WeekdayKey, WeeklyAvailabilityDay>>;
  blocked_dates: string[];
  services: BookingServiceOption[];
  confirmation_mode: 'manual' | 'auto';
  instructions: string | null;
  created_at?: string;
  updated_at?: string;
}

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'cancelled_by_client'
  | 'cancelled_by_owner'
  | 'completed'
  | 'no_show';

export interface Booking {
  id: string;
  listing_id: string;
  service_name: string;
  service_mode: string;
  starts_at: string;
  ends_at: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  notes: string | null;
  status: BookingStatus;
  cancellation_token: string;
  owner_notes: string | null;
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
