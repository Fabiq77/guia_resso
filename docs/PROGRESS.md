# PROGRESS.md — Registro Vivo de Execução

> Atualize este arquivo ao final de cada bloco/fase antes de encerrar ou trocar de janela de contexto.

## Estado Atual
- **Fase atual:** Evolução v2 + Hardening Técnico concluídos e validados no Supabase ao vivo — pronto para **Deploy Comercial na Vercel Pro + Auditoria Lighthouse**
- **Próximo passo:** Fazer commit/push das entregas v2, preencher chaves de produção (`RESEND_API_KEY`, `MERCADOPAGO_*`, `TURNSTILE_*`, `CRON_SECRET`) na Vercel Pro, executar auditoria Lighthouse Mobile/Desktop ≥ 90 e validar webhook Mercado Pago Sandbox.

---

## Checklist das Fases

### Bloco 0 — Fundação Documental & Migração Limpa
- [x] Entrevista `/grill-me` concluída e escopo fechado
- [x] `AGENTS.md`, `.agents/rules/project-context.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/PROGRESS.md` criados
- [x] Dados reais (`26` anúncios, `25` perfis, `7` artigos, `7` páginas institucionais/legais) extraídos para `migration/data/*.json` e `71` imagens convertidas para WebP (`3,33 MB`, `0` imagens ausentes) em `migration/media/`
- [x] Limpeza segura dos ~810 MB excedentes em `c:\Users\Fabiana\resso\backup-atual\` (preservado `backup_2023-05-25-1829_..._1d2388ae2127-db.gz`, 34,77 MB)

### Fase 1 — Setup Next.js + Design System + Banco Supabase
- [x] Projeto Next.js `15.5.29` (App Router, TypeScript strict, Tailwind v4) inicializado em `c:\Users\Fabiana\resso\plataforma\`
- [x] Fontes `Fraunces` + `Plus Jakarta Sans` + tokens CSS (`#FAF8F5`, `#0F3D3E`, `#C58B3A`) + componentes base (`Button`, `Badge`, `Card`)
- [x] Migrations SQL (`0001`..`0004` incluindo `202611270004_grants.sql`) aplicadas no Supabase com 13 tabelas, triggers de proteção, RLS e 3 buckets Storage
- [x] Seed ao vivo executado (`npm run seed:supabase`): `8` categorias, `3` planos, `25` perfis, `26` anúncios, `7` artigos e mídias WebP no Supabase Storage
- [x] `npm run typecheck`, `npm run lint` e `npm run build` validados sem erros (`103 kB` First Load JS)

### Fase 2 — Site Público & SEO Programático (100% Dados Reais Supabase)
- [x] Camada `src/lib/data/repository.ts` 100% conectada ao Supabase ao vivo (todo fallback/mock removido)
- [x] Home editorial com busca por necessidade/categoria/localidade/modalidade, 8 categorias, destaques, curadoria e últimos artigos
- [x] Diretório `/ache-aqui` e rotas SEO programáticas `/categoria/[slug]` e `/categoria/[slug]/[estado]/[cidade]` com `BreadcrumbList` JSON-LD
- [x] Mini-site `/profissional/[slug]` com galeria WebP, `VideoFacade` lazy (YouTube/Vimeo), campos por segmento, cupons reais, reviews reais, WhatsApp rastreado e formulário de contato gravando no Supabase
- [x] Blog (`/blog`, `/blog/[slug]` com `BlogPosting` JSON-LD), `/cupons`, `/quero-ser-anunciante`, `/links`, `/contato` e páginas LGPD (`/termos-de-uso`, `/termos-de-adesao`, `/politicas-de-privacidade`, `/politica-de-cookies`)
- [x] `sitemap.ts`, `robots.ts`, `/api/analytics/event` e `/api/contact` gravando diretamente no Supabase
- [x] Repositório Git isolado conectado e publicado em `https://github.com/Fabiq77/guia_resso.git`

### Fase 3 — Dashboard do Anunciante, Reviews & Pagamentos
- [x] `src/middleware.ts` + Supabase Auth (`/entrar`, `/cadastrar`, `/auth/callback`, `/auth/sair`)
- [x] Dashboard `/painel` completo: visão geral + onboarding + checklist de qualidade, editor `/painel/anuncio` (com campos dinâmicos JSONB por categoria), mídia `/painel/midia` (upload Supabase Storage respeitando `max_photos`), `/painel/assinatura`, `/painel/avaliacoes` e `/painel/metricas` (7d/30d/90d)
- [x] Reviews verificados (`POST /api/reviews` + Turnstile + token e-mail `/avaliacoes/confirmar` + resposta do anunciante em `/api/painel/reviews/[id]/reply`)
- [x] Mercado Pago real (`POST /api/payments/checkout` curadoria-first + `POST /api/webhooks/mercadopago` com HMAC-SHA256 e idempotência em `payment_events`)
- [x] E-mails transacionais Resend (`src/lib/email/resend.ts`) + Cron de lembrete 5 dias / expiração (`/api/cron/expirations`)
- [x] `lint`, `build`, `typecheck` e testes HTTP ao vivo das travas de segurança aprovados

### Fase 4 — Painel Admin, Ads Internos & Analytics Completo
- [x] `/admin` (fila de curadoria, Cortesia manual, CRUD categorias/campos JSONB, CRUD planos/entitlements)
- [x] Gestão de campanhas de Ads internos (`featured_campaigns`) com tracking de impressões/cliques
- [x] Dashboard Analytics completo (funil, receita, top anúncios/categorias, buscas sem resultado)

### Fase 5 — Verificação Final, Core Web Vitals & Deploy
- [x] `npm run lint && npm run typecheck && npm run build` passando sem erros
- [x] Testes de isolamento RLS, bloqueios de escalada de plano, agendamento E2E e fluxos completos autenticados
- [ ] Testes finais de webhook Mercado Pago Sandbox com credenciais de produção/sandbox
- [ ] Auditoria Lighthouse Mobile & Desktop ≥ 90 (LCP < 2.5s, CLS < 0.1, INP < 200ms)
- [ ] Deploy comercial na Vercel Pro + DNS/Turnstile Cloudflare + Resend DNS verificados

### Evolução v2 — Paletas, 3 Modelos Mini-Site, Agendamento, Wizard & Métricas Completas
- [x] Migration `202611290005_v2_minisites_bookings_approval.sql` aplicada no Supabase (`listing_verifications`, `booking_settings`, `bookings`, `categories.theme_palette`, `listings.minisite_template/minisite_config/terms_accepted_at`, endurecimento de triggers e RLS)
- [x] Paletas editoriais por categoria (`src/lib/theme/category-palettes.ts` + editor visual no `/admin/categorias`)
- [x] 3 modelos de mini-site (`spotlight_mosaic`, `editorial_authority`, `vitrine_showcase`) + `SpotlightBanner` + `/ache-aqui` com sidebar esquerda e alternador Grade/Lista/Por Região
- [x] Sistema de agendamento completo com ativação por plano no `/admin/planos`, override no `/admin/anuncios`, motor timezone-aware (`America/Sao_Paulo`), `.ics`, Google Calendar, cancelamento POST e gestão em `/painel/agendamento`
- [x] Wizard 4 etapas (`/painel/anuncio`) com score em tempo real, upload inline, campos dinâmicos completos, verificação privada (`listing_verifications`) e preview administrativo (`/admin/anuncios/[id]/preview`)
- [x] Dashboard do anunciante completo: `/painel` (checklist clicável + sparkline + próximos agendamentos/leads), `/painel/metricas` (deltas %, gráfico diário SVG/CSS, canais, origens reais, CSV), `/painel/mensagens`, `/painel/cupons`, `/painel/perfil` e ciclos trimestral/anual no checkout
- [x] Correções críticas: idempotência status-scoped no webhook Mercado Pago, notificação via `resolveListingOwnerEmail` + `lead_submit` no `/api/contact`, open-redirect fix no `/auth/callback`, `TurnstileWidget` client-side, CSP em `next.config.ts` e `vercel.json` Cron diário

---

## Session Handoff Log
- **2026-11-27 (Bloco 0):** Escopo completo fechado via `/grill-me`. Bloco 0 concluído em `c:\Users\Fabiana\resso\plataforma\`: documentação persistente criada, `26` anúncios + `25` perfis + `7` artigos + `7` páginas extraídos para `migration/data/`, `71/71` imagens recuperadas (incluindo espelhos `webp-express` de `others.zip`) e convertidas para WebP (`3,33 MB`, `0` faltantes) em `migration/media/`, e ~810 MB excedentes removidos de `backup-atual\` preservando apenas `backup_2023-05-25-...-db.gz`.
- **2026-11-27 (Fase 1):** Projeto Next.js `15.5.29` (App Router, TypeScript strict, Tailwind v4) criado com Design System editorial, 3 migrations SQL/RLS/Storage/Seed em `supabase/migrations/`, clientes Supabase, helpers de entitlements/qualidade e `scripts/seed-supabase.ts`. `typecheck`, `lint` e `build` passaram com sucesso.
- **2026-11-27 (Fase 2):** Site público completo construído com camada unificada Supabase + fallback local limpo (`migration/data/*.json` + `public/legacy-media/`), busca `/ache-aqui`, SEO programático (`/categoria/[slug]` e cidade), mini-sites `/profissional/[slug]` com `VideoFacade` e tracking, `/blog`, `/cupons`, `/quero-ser-anunciante`, páginas LGPD, `sitemap.xml`, `robots.txt` e APIs `/api/analytics/event` e `/api/contact`. `lint`, `build` e `typecheck` aprovados sem avisos.
- **2026-11-27 (Conexão Supabase + GitHub):** Migration `202611270004_grants.sql` aplicada; `npm run seed:supabase` populou `25` perfis, `26` anúncios, `7` artigos e mídias WebP no Storage; todo código mock/fallback removido (`repository.ts` e `/api/contact` 100% Supabase real); repositório isolado publicado em `https://github.com/Fabiq77/guia_resso.git`.
- **2026-11-27 (Fase 3):** Middleware Auth, `/entrar`, `/cadastrar`, Painel do Anunciante (`/painel`, `/painel/anuncio`, `/painel/midia`, `/painel/assinatura`, `/painel/avaliacoes`, `/painel/metricas`), Reviews verificados por token de e-mail, Resend transacional, Checkout + Webhook HMAC Mercado Pago e Cron de expiração implementados sem mocks. `lint`, `build`, `typecheck` e verificação HTTP ao vivo aprovados.
- **2026-11-27 (Fase 4):** Painel Administrativo completo (`/admin`, `/admin/anuncios`, `/admin/campanhas`, `/admin/avaliacoes`, `/admin/categorias`, `/admin/planos`, `/admin/blog`, `/admin/cupons`, `/admin/mensagens`) com dupla barreira de acesso (`requireAdminPage` + `requireAdminApi` retornando 401/403), APIs REST `/api/admin/**` com validação Zod e revalidação ISR, e-mails Resend de Cortesia/Ajustes/Recusa, script CLI `npm run promote:admin`, Ads internos (`SponsoredSlot` em `/`, `/ache-aqui` e `/categoria/[slug]` com `IntersectionObserver` + `ad_impression`/`ad_click`), telemetria real de buscas em `search_queries` e cliques em cupons (`coupon_click`), além de Dashboard Analytics Executivo em SVG/CSS leve. `npm run typecheck`, `npm run lint` e `npm run build` (`103 kB` First Load JS compartilhado) aprovados sem avisos; verificação Supabase ao vivo confirmou RLS em 13/13 tabelas, 3 buckets Storage e `202611270004_grants.sql` sincronizado; `fabianagrq@gmail.com` provisionado e promovido a `role='admin'`; bateria E2E autenticada aprovada (`SUITE_A_ANON`, `SUITE_B_ADVERTISER_BLOCKED` 307/403, `SUITE_C_ADMIN_PAGES` 10/10 com 200 e `SUITE_C_ADMIN_CRUD` com Campaigns + Home Ad + Analytics + Categories + Coupons + Blog).
- **2026-11-29 (Evolução v2 + Hardening Fase 5):** Aplicada migration `202611290005_v2_minisites_bookings_approval.sql` no Supabase ao vivo. Implementados 3 modelos de mini-site (`spotlight_mosaic`, `editorial_authority`, `vitrine_showcase`) com paletas cromáticas por categoria editáveis no Admin, `SpotlightBanner` mosaico + curva SVG e diretório `/ache-aqui` com sidebar temática e alternador Grade/Lista/Por Região; sistema completo de Agendamento Online ativado via Admin por plano (`allow_booking`) + override por anúncio, motor timezone-aware (`America/Sao_Paulo`), índice anti-conflito, `.ics`/Google Calendar, cancelamento POST e `/painel/agendamento`; Wizard de 4 etapas em `/painel/anuncio` com verificação privada LGPD (`listing_verifications`) e preview administrativo `/admin/anuncios/[id]/preview`; `/painel/metricas` com deltas %, gráfico SVG/CSS, canais, origens reais (`NavigationOriginTracker`) e CSV; `/painel/mensagens`, `/painel/cupons`, `/painel/perfil` e ciclos 90d/365d no checkout; correções no webhook Mercado Pago, `/api/contact`, `/auth/callback`, `TurnstileWidget`, `CSP` e `vercel.json`. Validados `typecheck`, `lint` (0 avisos), `build` (`103 kB` compartilhado) e suíte E2E + RLS ao vivo (`TEST_1` a `TEST_5` todos PASS, com limpeza integral).
