-- Migration 0002: Row Level Security (RLS), field protection triggers, and Storage buckets

-- Enable RLS on all 13 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.featured_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_queries ENABLE ROW LEVEL SECURITY;

-- Helper functions
CREATE OR REPLACE FUNCTION public.current_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE auth_user_id = auth.uid()
      AND role = 'admin'
  );
$$;

-- Protect admin-only listing fields from non-admin updates
CREATE OR REPLACE FUNCTION public.protect_listing_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'service_role' OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.profile_id IS DISTINCT FROM OLD.profile_id
     OR NEW.featured IS DISTINCT FROM OLD.featured
     OR NEW.is_courtesy IS DISTINCT FROM OLD.is_courtesy
     OR NEW.courtesy_until IS DISTINCT FROM OLD.courtesy_until
     OR NEW.entitlement_overrides IS DISTINCT FROM OLD.entitlement_overrides
     OR NEW.expires_at IS DISTINCT FROM OLD.expires_at
     OR NEW.published_at IS DISTINCT FROM OLD.published_at
     OR NEW.review_notes IS DISTINCT FROM OLD.review_notes THEN
    RAISE EXCEPTION 'Unauthorized modification of admin-managed listing fields';
  END IF;

  -- Non-admins cannot self-publish or force payment-only states
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status NOT IN ('draft', 'pending_review', 'paused') THEN
      RAISE EXCEPTION 'Only administrators or payment webhooks can set listing status to %', NEW.status;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_listing_admin_fields
  BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.protect_listing_admin_fields();

-- 1. PROFILES policies
CREATE POLICY "Public can read profiles with published listings"
  ON public.profiles FOR SELECT
  USING (
    id = public.current_profile_id()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.profile_id = profiles.id AND l.status = 'published'
    )
  );

CREATE POLICY "Users can update own profile (excluding role)"
  ON public.profiles FOR UPDATE
  USING (auth_user_id = auth.uid() OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (auth_user_id = auth.uid() AND role = 'advertiser')
  );

-- 2. CATEGORIES policies
CREATE POLICY "Public can read active categories"
  ON public.categories FOR SELECT
  USING (active = true OR public.is_admin());

CREATE POLICY "Admins manage categories"
  ON public.categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. PLANS policies
CREATE POLICY "Public can read active plans"
  ON public.plans FOR SELECT
  USING (active = true OR public.is_admin());

CREATE POLICY "Admins manage plans"
  ON public.plans FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. LISTINGS policies
CREATE POLICY "Public reads published listings; owners and admins read theirs"
  ON public.listings FOR SELECT
  USING (
    status = 'published'
    OR profile_id = public.current_profile_id()
    OR public.is_admin()
  );

CREATE POLICY "Authenticated advertisers insert own draft/pending listing"
  ON public.listings FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      profile_id = public.current_profile_id()
      AND status IN ('draft', 'pending_review')
      AND featured = false
      AND is_courtesy = false
    )
  );

CREATE POLICY "Owners update own listings; admins update any"
  ON public.listings FOR UPDATE
  USING (profile_id = public.current_profile_id() OR public.is_admin())
  WITH CHECK (profile_id = public.current_profile_id() OR public.is_admin());

CREATE POLICY "Admins delete listings"
  ON public.listings FOR DELETE
  USING (public.is_admin());

-- 5. SUBSCRIPTIONS policies
CREATE POLICY "Owners and admins read subscriptions"
  ON public.subscriptions FOR SELECT
  USING (profile_id = public.current_profile_id() OR public.is_admin());

CREATE POLICY "Admins manage subscriptions"
  ON public.subscriptions FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. PAYMENT EVENTS policies (service_role / admin only)
CREATE POLICY "Admins read payment events"
  ON public.payment_events FOR SELECT
  USING (public.is_admin());

-- 7. REVIEWS policies
CREATE POLICY "Public reads approved reviews; owners read own listing reviews"
  ON public.reviews FOR SELECT
  USING (
    status = 'approved'
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = reviews.listing_id AND l.profile_id = public.current_profile_id()
    )
  );

CREATE POLICY "Admins moderate reviews"
  ON public.reviews FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8. FEATURED CAMPAIGNS policies
CREATE POLICY "Public reads active campaigns in window"
  ON public.featured_campaigns FOR SELECT
  USING (
    public.is_admin()
    OR (active = true AND now() BETWEEN starts_at AND ends_at)
  );

CREATE POLICY "Admins manage featured campaigns"
  ON public.featured_campaigns FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 9. COUPONS policies
CREATE POLICY "Public reads active coupons for published listings"
  ON public.coupons FOR SELECT
  USING (
    public.is_admin()
    OR (
      active = true
      AND (expires_at IS NULL OR expires_at > now())
      AND (
        listing_id IS NULL
        OR EXISTS (
          SELECT 1 FROM public.listings l
          WHERE l.id = coupons.listing_id AND l.status = 'published'
        )
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = coupons.listing_id AND l.profile_id = public.current_profile_id()
    )
  );

CREATE POLICY "Admins and eligible owners manage coupons"
  ON public.coupons FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = coupons.listing_id AND l.profile_id = public.current_profile_id()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = coupons.listing_id AND l.profile_id = public.current_profile_id()
    )
  );

-- 10. BLOG POSTS policies
CREATE POLICY "Public reads published blog posts"
  ON public.blog_posts FOR SELECT
  USING (status = 'published' OR public.is_admin());

CREATE POLICY "Admins manage blog posts"
  ON public.blog_posts FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 11. CONTACT SUBMISSIONS policies (admin-only SELECT; inserts happen server-side via service_role after Turnstile)
CREATE POLICY "Admins read contact submissions"
  ON public.contact_submissions FOR SELECT
  USING (public.is_admin());

-- 12. ANALYTICS EVENTS policies
CREATE POLICY "Owners read own listing analytics; admins read all"
  ON public.analytics_events FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = analytics_events.listing_id AND l.profile_id = public.current_profile_id()
    )
  );

-- 13. SEARCH QUERIES policies
CREATE POLICY "Admins read search queries"
  ON public.search_queries FOR SELECT
  USING (public.is_admin());

-- Storage Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('listings-media', 'listings-media', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']),
  ('blog-media', 'blog-media', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif']),
  ('avatars', 'avatars', true, 2097152, ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/avif'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read media buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('listings-media', 'blog-media', 'avatars'));

CREATE POLICY "Authenticated upload to own folder in listings-media or avatars"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('listings-media', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Authenticated update/delete own objects"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('listings-media', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Admins manage all storage objects"
  ON storage.objects FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
