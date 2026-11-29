-- Migration 0005: Evolution v2 — Category Palettes, 3 Mini-site Templates, Bookings, LGPD Verifications & RLS Hardening

-- 1. Categories: theme_palette JSONB + 8 curated editorial palettes
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS theme_palette jsonb NOT NULL DEFAULT '{}'::jsonb;

UPDATE public.categories
SET theme_palette = CASE slug
  WHEN 'saude-e-terapias' THEN '{"hero_bg":"#0F3D3E","accent":"#C58B3A","soft_bg":"#EEF5F4","border_tint":"#CBE0DD"}'::jsonb
  WHEN 'clinicas-e-veterinaria' THEN '{"hero_bg":"#173B5E","accent":"#2B7A78","soft_bg":"#EDF4F8","border_tint":"#C9DCE8"}'::jsonb
  WHEN 'advocacia-e-juridico' THEN '{"hero_bg":"#1B2A41","accent":"#B68A45","soft_bg":"#EFF2F7","border_tint":"#CED6E3"}'::jsonb
  WHEN 'imoveis-e-imobiliarias' THEN '{"hero_bg":"#5E2B1F","accent":"#C58B3A","soft_bg":"#F8F1ED","border_tint":"#E6D2C7"}'::jsonb
  WHEN 'beleza-e-estetica' THEN '{"hero_bg":"#5C2434","accent":"#C4836A","soft_bg":"#F9F0F2","border_tint":"#E8CDD5"}'::jsonb
  WHEN 'educacao-e-mentoria' THEN '{"hero_bg":"#1E3A5F","accent":"#C88424","soft_bg":"#EEF3F9","border_tint":"#CBD8EA"}'::jsonb
  WHEN 'comercio-e-moda' THEN '{"hero_bg":"#254132","accent":"#C4763C","soft_bg":"#EFF4F1","border_tint":"#CCDCD2"}'::jsonb
  WHEN 'servicos-e-consultoria' THEN '{"hero_bg":"#24323F","accent":"#C58B3A","soft_bg":"#EFF3F6","border_tint":"#CED7E0"}'::jsonb
  ELSE theme_palette
END
WHERE theme_palette = '{}'::jsonb;

-- 2. Plans: add allow_booking & allowed_templates into entitlements JSONB
UPDATE public.plans
SET entitlements = entitlements || '{"allow_booking":false,"allowed_templates":["spotlight_mosaic"]}'::jsonb
WHERE slug = 'essencial' AND NOT (entitlements ? 'allow_booking');

UPDATE public.plans
SET entitlements = entitlements || '{"allow_booking":true,"allowed_templates":["spotlight_mosaic","editorial_authority","vitrine_showcase"]}'::jsonb
WHERE slug IN ('profissional', 'destaque') AND NOT (entitlements ? 'allow_booking');

UPDATE public.plans
SET entitlements = entitlements || '{"allow_booking":false,"allowed_templates":["spotlight_mosaic"]}'::jsonb
WHERE NOT (entitlements ? 'allow_booking');

-- 3. Listings: minisite_template, minisite_config, terms_accepted_at
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS minisite_template text NOT NULL DEFAULT 'spotlight_mosaic',
  ADD COLUMN IF NOT EXISTS minisite_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.listings'::regclass
      AND conname = 'listings_minisite_template_check'
  ) THEN
    ALTER TABLE public.listings
      ADD CONSTRAINT listings_minisite_template_check
      CHECK (minisite_template IN ('spotlight_mosaic', 'editorial_authority', 'vitrine_showcase'));
  END IF;
END $$;

-- 4. Analytics events: expand event_type CHECK safely
DO $$
DECLARE
  c_name text;
BEGIN
  SELECT conname INTO c_name
  FROM pg_constraint
  WHERE conrelid = 'public.analytics_events'::regclass
    AND contype = 'c'
    AND pg_get_constraintdef(oid) ILIKE '%event_type%';

  IF c_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.analytics_events DROP CONSTRAINT %I', c_name);
  END IF;

  ALTER TABLE public.analytics_events
    ADD CONSTRAINT analytics_events_event_type_check
    CHECK (
      event_type IN (
        'listing_view',
        'whatsapp_click',
        'phone_click',
        'website_click',
        'instagram_click',
        'coupon_click',
        'ad_impression',
        'ad_click',
        'booking_click',
        'booking_created',
        'lead_submit'
      )
    );
END $$;

-- 5. Contact submissions: workflow status + owner SELECT for listing inquiries
ALTER TABLE public.contact_submissions
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS replied_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.contact_submissions'::regclass
      AND conname = 'contact_submissions_status_check'
  ) THEN
    ALTER TABLE public.contact_submissions
      ADD CONSTRAINT contact_submissions_status_check
      CHECK (status IN ('new', 'replied', 'archived'));
  END IF;
END $$;

DROP POLICY IF EXISTS "Listing owners read own listing inquiries" ON public.contact_submissions;
CREATE POLICY "Listing owners read own listing inquiries"
  ON public.contact_submissions FOR SELECT
  USING (
    form_type = 'listing_inquiry'
    AND listing_id IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = contact_submissions.listing_id
        AND l.profile_id = public.current_profile_id()
    )
  );

-- 6. Listing Verifications (LGPD isolated PII — NO anon access)
CREATE TABLE IF NOT EXISTS public.listing_verifications (
  listing_id uuid PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
  document_type text CHECK (document_type IN ('cpf', 'cnpj')),
  document_number text,
  registry_code text,
  reviewer_message text,
  submitted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_listing_verifications_updated_at ON public.listing_verifications;
CREATE TRIGGER trg_listing_verifications_updated_at
  BEFORE UPDATE ON public.listing_verifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.listing_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners and admins manage listing verifications" ON public.listing_verifications;
CREATE POLICY "Owners and admins manage listing verifications"
  ON public.listing_verifications FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_verifications.listing_id
        AND l.profile_id = public.current_profile_id()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = listing_verifications.listing_id
        AND l.profile_id = public.current_profile_id()
    )
  );

REVOKE ALL ON public.listing_verifications FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listing_verifications TO authenticated, service_role;

-- 7. Booking Settings
CREATE TABLE IF NOT EXISTS public.booking_settings (
  listing_id uuid PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  mode text NOT NULL DEFAULT 'native' CHECK (mode IN ('native', 'external_link')),
  external_url text,
  slot_duration_minutes int NOT NULL DEFAULT 60 CHECK (slot_duration_minutes BETWEEN 15 AND 240),
  buffer_minutes int NOT NULL DEFAULT 15 CHECK (buffer_minutes BETWEEN 0 AND 120),
  min_notice_hours int NOT NULL DEFAULT 4 CHECK (min_notice_hours BETWEEN 0 AND 168),
  max_advance_days int NOT NULL DEFAULT 30 CHECK (max_advance_days BETWEEN 1 AND 180),
  timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  weekly_availability jsonb NOT NULL DEFAULT '{}'::jsonb,
  blocked_dates date[] NOT NULL DEFAULT '{}',
  services jsonb NOT NULL DEFAULT '[]'::jsonb,
  confirmation_mode text NOT NULL DEFAULT 'manual' CHECK (confirmation_mode IN ('manual', 'auto')),
  instructions text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_booking_settings_updated_at ON public.booking_settings;
CREATE TRIGGER trg_booking_settings_updated_at
  BEFORE UPDATE ON public.booking_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.booking_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public reads enabled booking settings for published listings" ON public.booking_settings;
CREATE POLICY "Public reads enabled booking settings for published listings"
  ON public.booking_settings FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = booking_settings.listing_id
        AND (
          l.profile_id = public.current_profile_id()
          OR (booking_settings.enabled = true AND l.status = 'published')
        )
    )
  );

DROP POLICY IF EXISTS "Owners and admins manage booking settings" ON public.booking_settings;
CREATE POLICY "Owners and admins manage booking settings"
  ON public.booking_settings FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = booking_settings.listing_id
        AND l.profile_id = public.current_profile_id()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = booking_settings.listing_id
        AND l.profile_id = public.current_profile_id()
    )
  );

GRANT SELECT ON public.booking_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.booking_settings TO authenticated, service_role;

-- 8. Bookings (NO anon access; anti-double-booking unique partial index)
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  service_name text NOT NULL,
  service_mode text NOT NULL DEFAULT 'online',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  client_name text NOT NULL,
  client_email text NOT NULL,
  client_phone text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'confirmed', 'cancelled_by_client', 'cancelled_by_owner', 'completed', 'no_show')
  ),
  cancellation_token text UNIQUE NOT NULL,
  owner_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_unique_slot
  ON public.bookings(listing_id, starts_at)
  WHERE status IN ('pending', 'confirmed');

CREATE INDEX IF NOT EXISTS idx_bookings_listing_starts
  ON public.bookings(listing_id, starts_at DESC);

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners and admins read bookings" ON public.bookings;
CREATE POLICY "Owners and admins read bookings"
  ON public.bookings FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = bookings.listing_id
        AND l.profile_id = public.current_profile_id()
    )
  );

DROP POLICY IF EXISTS "Owners and admins update bookings" ON public.bookings;
CREATE POLICY "Owners and admins update bookings"
  ON public.bookings FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = bookings.listing_id
        AND l.profile_id = public.current_profile_id()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.listings l
      WHERE l.id = bookings.listing_id
        AND l.profile_id = public.current_profile_id()
    )
  );

REVOKE ALL ON public.bookings FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookings TO authenticated, service_role;

-- 9. Harden protect_listing_admin_fields() against plan_id escalation and accidental status downgrade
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

  IF NEW.plan_id IS DISTINCT FROM OLD.plan_id
     AND OLD.status IN ('approved_awaiting_payment', 'published', 'paused', 'expired') THEN
    RAISE EXCEPTION 'Plan changes after approval must go through checkout or an administrator';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status = 'approved_awaiting_payment' AND NEW.status = 'draft' THEN
      RAISE EXCEPTION 'Cannot revert approved listing back to draft directly';
    END IF;
    IF NEW.status NOT IN ('draft', 'pending_review', 'paused') THEN
      RAISE EXCEPTION 'Only administrators or payment webhooks can set listing status to %', NEW.status;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 10. Harden coupons RLS: direct mutations restricted to admin (advertisers mutate via /api/painel/coupons)
DROP POLICY IF EXISTS "Admins and eligible owners manage coupons" ON public.coupons;
DROP POLICY IF EXISTS "Admins manage coupons" ON public.coupons;
CREATE POLICY "Admins manage coupons"
  ON public.coupons FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
