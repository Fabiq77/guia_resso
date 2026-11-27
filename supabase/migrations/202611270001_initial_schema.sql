-- Migration 0001: Initial schema for Guia Comercial Ressonantes Quanticos

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Profiles (auth_user_id nullable allows seeding legacy vendors cleanly and claiming on signup)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  role text NOT NULL DEFAULT 'advertiser' CHECK (role IN ('admin', 'advertiser')),
  full_name text NOT NULL,
  slug text UNIQUE NOT NULL,
  bio text,
  avatar_url text,
  whatsapp text,
  phone text,
  instagram_url text,
  website_url text,
  session_price text,
  legacy_wp_id int UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Categories (macro categories + optional sub-categories + dynamic JSONB field definitions)
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  seo_title text,
  seo_description text,
  icon text,
  field_schema jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Plans (DB-driven entitlements configurable in Admin)
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  price_monthly_cents int NOT NULL,
  price_quarterly_cents int,
  price_yearly_cents int,
  mp_preapproval_plan_id text,
  entitlements jsonb NOT NULL,
  highlighted boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Listings
CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  plan_id uuid REFERENCES public.plans(id) ON DELETE SET NULL,
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN (
      'draft',
      'pending_review',
      'changes_requested',
      'approved_awaiting_payment',
      'published',
      'paused',
      'expired',
      'rejected'
    )
  ),
  review_notes text,
  is_courtesy boolean NOT NULL DEFAULT false,
  courtesy_until timestamptz,
  entitlement_overrides jsonb NOT NULL DEFAULT '{}'::jsonb,
  short_description text,
  description text,
  profession text,
  practice_areas text[] NOT NULL DEFAULT '{}',
  service_mode text[] NOT NULL DEFAULT '{}',
  country text NOT NULL DEFAULT 'Brasil',
  state text,
  city text,
  neighborhood text,
  business_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  segment_fields jsonb NOT NULL DEFAULT '{}'::jsonb,
  whatsapp text,
  phone text,
  public_email text,
  instagram_url text,
  website_url text,
  session_price text,
  cover_image_url text,
  gallery_urls text[] NOT NULL DEFAULT '{}',
  video_urls text[] NOT NULL DEFAULT '{}',
  featured boolean NOT NULL DEFAULT false,
  quality_score int NOT NULL DEFAULT 0,
  legacy_wp_id int UNIQUE,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_listings_status_cat ON public.listings(status, category_id);
CREATE INDEX idx_listings_geo ON public.listings(status, state, city);
CREATE INDEX idx_listings_areas_gin ON public.listings USING gin(practice_areas);

-- 5. Subscriptions
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.plans(id),
  billing_mode text NOT NULL CHECK (billing_mode IN ('recurring_preapproval', 'one_time_pix', 'one_time_card', 'courtesy')),
  mp_external_id text UNIQUE,
  status text NOT NULL CHECK (status IN ('pending', 'authorized', 'paused', 'cancelled', 'expired')),
  amount_cents int NOT NULL DEFAULT 0,
  current_period_start timestamptz,
  current_period_end timestamptz,
  reminder_5d_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Payment Events (idempotency log for Mercado Pago webhooks)
CREATE TABLE public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'mercadopago',
  provider_event_id text UNIQUE NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Verified Reviews
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  reviewer_name text NOT NULL,
  reviewer_email text NOT NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL,
  email_verified boolean NOT NULL DEFAULT false,
  verification_token text,
  status text NOT NULL DEFAULT 'pending_verification' CHECK (
    status IN ('pending_verification', 'pending_moderation', 'approved', 'rejected')
  ),
  owner_reply text,
  owner_replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_reviews_listing_status ON public.reviews(listing_id, status);

-- 8. Featured Campaigns (Internal Ads)
CREATE TABLE public.featured_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  placement text NOT NULL CHECK (placement IN ('home_top', 'category_banner', 'search_top')),
  priority int NOT NULL DEFAULT 10,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_campaigns_active_window ON public.featured_campaigns(placement, active, starts_at, ends_at);

-- 9. Coupons
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES public.listings(id) ON DELETE CASCADE,
  title text NOT NULL,
  code text,
  description text,
  discount_label text,
  external_url text,
  expires_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Blog Posts
CREATE TABLE public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  excerpt text,
  content_markdown text NOT NULL,
  cover_image_url text,
  category text,
  tags text[] NOT NULL DEFAULT '{}',
  seo_title text,
  seo_description text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  legacy_wp_id int UNIQUE,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Contact Submissions
CREATE TABLE public.contact_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_type text NOT NULL CHECK (form_type IN ('contact', 'listing_inquiry', 'advertiser_lead')),
  listing_id uuid REFERENCES public.listings(id) ON DELETE SET NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 12. Analytics Events
CREATE TABLE public.analytics_events (
  id bigserial PRIMARY KEY,
  listing_id uuid REFERENCES public.listings(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES public.featured_campaigns(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (
    event_type IN (
      'listing_view',
      'whatsapp_click',
      'phone_click',
      'website_click',
      'instagram_click',
      'coupon_click',
      'ad_impression',
      'ad_click'
    )
  ),
  referrer_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_analytics_listing_date ON public.analytics_events(listing_id, event_type, created_at);

-- 13. Search Queries (SEO & gap intelligence)
CREATE TABLE public.search_queries (
  id bigserial PRIMARY KEY,
  query_text text,
  category_slug text,
  city text,
  service_mode text,
  results_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_listings_updated_at BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_blog_posts_updated_at BEFORE UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile when a new Supabase auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  base_name text;
  base_slug text;
BEGIN
  base_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    split_part(COALESCE(NEW.email, 'usuario'), '@', 1)
  );
  base_slug := regexp_replace(lower(base_name), '[^a-z0-9]+', '-', 'g');
  base_slug := trim(both '-' from base_slug);
  IF base_slug = '' THEN
    base_slug := 'perfil';
  END IF;
  base_slug := base_slug || '-' || substr(NEW.id::text, 1, 6);

  INSERT INTO public.profiles (auth_user_id, full_name, slug)
  VALUES (NEW.id, base_name, base_slug)
  ON CONFLICT (auth_user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
