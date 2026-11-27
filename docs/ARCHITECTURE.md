# Arquitetura Técnica — Guia Comercial Ressonantes Quânticos

## 1. Visão Geral da Arquitetura

```mermaid
flowchart LR
    U["Visitante / Googlebot"] --> CF["Cloudflare (DNS + SSL + Turnstile)"]
    CF --> V["Next.js App Router (Vercel Pro - SSR/ISR)"]
    A["Anunciante / Admin"] --> V
    V --> SB["Supabase (PostgreSQL + RLS + Auth + Storage WebP)"]
    V --> RS["Resend (E-mail Transacional SPF/DKIM/DMARC)"]
    V --> MP["Mercado Pago (Assinaturas + Checkout Pro)"]
    MP -- "Webhook HMAC-SHA256" --> V
```

## 2. Máquina de Estados do Anúncio & Cobrança

```mermaid
stateDiagram-v2
    [*] --> draft: Anunciante cria rascunho
    draft --> pending_review: Envia para curadoria
    pending_review --> changes_requested: Admin pede ajustes
    changes_requested --> pending_review: Anunciante reenvia
    pending_review --> rejected: Admin recusa
    pending_review --> approved_awaiting_payment: Admin aprova (gera checkout)
    pending_review --> published: Admin publica como Cortesia
    approved_awaiting_payment --> published: Webhook Mercado Pago aprovado
    published --> paused: Admin pausa / Cancelamento
    published --> expired: Vencimento sem renovacao
    expired --> published: Renovacao confirmada
```

---

## 3. Schema PostgreSQL / Supabase (DDL Base)

> **Princípio:** 100% das tabelas possuem `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`.

### 3.1 `profiles`
```sql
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
```

### 3.2 `categories` (Hierarquia + Campos Dinâmicos por Segmento)
```sql
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  seo_title text,
  seo_description text,
  icon text,
  -- Ex: [{"key":"oab","label":"Número OAB","type":"text","placeholder":"OAB/SP 123456","required":false}]
  field_schema jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

### 3.3 `plans` (Entitlements Configuráveis no Admin)
```sql
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  price_monthly_cents int NOT NULL,
  price_quarterly_cents int,
  price_yearly_cents int,
  mp_preapproval_plan_id text,
  -- Ex: {"max_photos":12,"allow_video":true,"max_videos":2,"allow_coupons":true,"max_coupons":2,"allow_reviews":true,"verified_badge":"verified","search_boost":20,"allow_ads":false,"analytics_level":"full"}
  entitlements jsonb NOT NULL,
  highlighted boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

### 3.4 `listings`
```sql
CREATE TABLE public.listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  plan_id uuid REFERENCES public.plans(id) ON DELETE SET NULL,
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'pending_review', 'changes_requested', 'approved_awaiting_payment', 'published', 'paused', 'expired', 'rejected')
  ),
  review_notes text,
  is_courtesy boolean NOT NULL DEFAULT false,
  courtesy_until timestamptz,
  entitlement_overrides jsonb NOT NULL DEFAULT '{}'::jsonb,
  short_description text,
  description text,
  profession text,
  practice_areas text[] NOT NULL DEFAULT '{}',
  service_mode text[] NOT NULL DEFAULT '{}', -- 'presencial' | 'online' | 'worldwide'
  country text NOT NULL DEFAULT 'Brasil',
  state text,
  city text,
  neighborhood text,
  business_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  segment_fields jsonb NOT NULL DEFAULT '{}'::jsonb, -- OAB, CRECI, CRP, convênios, etc.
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
  legacy_wp_id int,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_listings_status_cat ON public.listings(status, category_id);
CREATE INDEX idx_listings_geo ON public.listings(status, state, city);
CREATE INDEX idx_listings_areas_gin ON public.listings USING gin(practice_areas);
```

### 3.5 `subscriptions` & `payment_events` (Mercado Pago Idempotente)
```sql
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.plans(id),
  billing_mode text NOT NULL CHECK (billing_mode IN ('recurring_preapproval', 'one_time_pix', 'one_time_card', 'courtesy')),
  mp_external_id text UNIQUE, -- preapproval_id ou payment_id
  status text NOT NULL CHECK (status IN ('pending', 'authorized', 'paused', 'cancelled', 'expired')),
  amount_cents int NOT NULL DEFAULT 0,
  current_period_start timestamptz,
  current_period_end timestamptz,
  reminder_5d_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL DEFAULT 'mercadopago',
  provider_event_id text UNIQUE NOT NULL, -- garante idempotência do webhook
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);
```

### 3.6 `reviews`, `featured_campaigns`, `coupons`, `blog_posts`, `contact_submissions`, `analytics_events`, `search_queries`
```sql
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  reviewer_name text NOT NULL,
  reviewer_email text NOT NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL,
  email_verified boolean NOT NULL DEFAULT false,
  verification_token text,
  status text NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification', 'pending_moderation', 'approved', 'rejected')),
  owner_reply text,
  owner_replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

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
  legacy_wp_id int,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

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

CREATE TABLE public.analytics_events (
  id bigserial PRIMARY KEY,
  listing_id uuid REFERENCES public.listings(id) ON DELETE CASCADE,
  campaign_id uuid REFERENCES public.featured_campaigns(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN ('listing_view', 'whatsapp_click', 'phone_click', 'website_click', 'instagram_click', 'coupon_click', 'ad_impression', 'ad_click')),
  referrer_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_analytics_listing_date ON public.analytics_events(listing_id, event_type, created_at);

CREATE TABLE public.search_queries (
  id bigserial PRIMARY KEY,
  query_text text,
  category_slug text,
  city text,
  service_mode text,
  results_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
```

---

## 4. Políticas RLS (Resumo Obrigatório)
- Função helper SQL `public.is_admin()`: verifica `EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')`.
- **`listings`:**
  - `SELECT` público quando `status = 'published'` OR `profile_id = auth.uid()` OR `is_admin()`.
  - `INSERT` autenticado com `profile_id = auth.uid()` e `status IN ('draft', 'pending_review')`.
  - `UPDATE` pelo dono apenas para campos editáveis (bloqueando via trigger/RPC ou server action qualquer alteração direta em `status = 'published'`, `featured`, `plan_id`, `is_courtesy`, `entitlement_overrides`), e irrestrito para `is_admin()`.
- **`reviews`:** `SELECT` público apenas quando `status = 'approved'`; `INSERT` via Server Action (`service_role`) após validar Turnstile + gerar token de verificação de e-mail; resposta (`owner_reply`) apenas para dono com plano elegível (`allow_reviews = true`).
- **`subscriptions`, `payment_events`:** `SELECT` do próprio `profile_id` ou `is_admin()`; `INSERT`/`UPDATE` **apenas** via `service_role` (webhook/admin).
- **`contact_submissions`, `search_queries`:** `INSERT` via Server Action validada (`Turnstile` + `Zod`); `SELECT` exclusivo `is_admin()`.
- **`analytics_events`:** `INSERT` via Route Handler/Server Action validada (rate limit leve, sem PII); `SELECT` para dono do `listing_id` ou `is_admin()`.
- **Storage (`listings-media`, `blog-media`, `avatars`):** leitura pública via CDN; upload autenticado restrito à pasta `{user_id}/...` validando MIME (`image/webp`, `image/jpeg`, `image/png`) e limite `max_photos` no servidor antes de gravar URL no anúncio.

---

## 5. Integrações & Segurança de Borda
1. **Mercado Pago (`/api/webhooks/mercadopago`):**
   - Valida header `x-signature` (HMAC-SHA256 com `MERCADOPAGO_WEBHOOK_SECRET`).
   - Verifica `provider_event_id` em `payment_events` (idempotência contra reenvios).
   - Consulta a API oficial do Mercado Pago (`GET /v1/payments/{id}` ou `/preapproval/{id}`) para confirmar status real antes de ativar `subscriptions` e publicar `listings`.
2. **Resend (E-mail):**
   - Remetente no domínio verificado (`contato@ressonantes.site` ou novo domínio configurado com SPF + DKIM + DMARC).
   - Templates React Email: boas-vindas, aprovação para pagamento, confirmação de publicação, lembrete de vencimento 5 dias antes, novo lead no anúncio, verificação de review.
3. **Cloudflare Turnstile & Headers:**
   - Widget invisível/managed em contato, envio de review e pré-cadastro.
   - `next.config.ts` com `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security` e `CSP` compatível com Mercado Pago, Turnstile, Supabase Storage e YouTube/Vimeo embeds.

---

## 6. SEO Programático & Core Web Vitals (≥ 90)
- **SSR + ISR (`revalidate`):** páginas de categorias, mini-sites e blog pré-renderizadas/cacheadas e revalidadas sob demanda (`revalidatePath`) quando o Admin aprova ou o anunciante edita.
- **Rotas SEO:** `/ache-aqui`, `/categoria/[slug]`, `/categoria/[slug]/[estado]/[cidade]`, `/profissional/[slug]`, `/blog/[slug]`.
- **JSON-LD estruturado:** `ProfessionalService` / `LocalBusiness` + `AggregateRating` no mini-site; `BlogPosting` no blog; `BreadcrumbList` em todas as páginas internas.
- **Vídeos sem perda de LCP:** componente `VideoFacade` exibe apenas a thumbnail WebP leve + botão play; o `<iframe>` do YouTube/Vimeo só é montado após o clique do usuário.
- **Analytics sem travar thread principal:** eventos internos gravados via endpoint próprio leve (`navigator.sendBeacon` / `fetch` `keepalive`) e GA4 opcional carregado via `@next/third-parties` após consentimento LGPD.
