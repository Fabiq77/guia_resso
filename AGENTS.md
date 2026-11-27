# AGENTS.md — Guia Comercial Ressonantes Quânticos

> **Leia isto primeiro em qualquer nova sessão ou troca de janela de contexto.**

## 1. Identidade do Projeto
Plataforma multissegmento de curadoria por confiança (**Guia Comercial Ressonantes Quânticos**), evoluída do legado WordPress/ListingHive (`ressonantes.site`) para uma arquitetura moderna, rápida, segura e orientada a retorno mensurável para o anunciante.

## 2. Stack Fechada (Não Trocar Sem Aprovação)
- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Banco de Dados, Auth & Storage:** Supabase (PostgreSQL + Row Level Security + Auth + Storage WebP)
- **E-mail Transacional:** Resend (domínio autenticado SPF/DKIM/DMARC)
- **Pagamentos:** Mercado Pago (Assinatura recorrente `preapproval` + Pix/Cartão avulso 30/90/365d via Checkout Pro + Webhook HMAC idempotente)
- **Anti-spam:** Cloudflare Turnstile (obrigatório em formulários públicos e reviews)
- **Hospedagem & DNS:** Vercel Pro (uso comercial liberado) + Cloudflare grátis (DNS, SSL, Turnstile)

## 3. Ordem Obrigatória de Leitura
Antes de planejar ou editar código em qualquer sessão futura, leia nesta ordem:
1. `docs/PROGRESS.md` — estado atual exato, últimas entregas e próximo passo
2. `docs/PRD.md` — regras de negócio, planos, entitlements, curadoria e fluxos
3. `docs/ARCHITECTURE.md` — schema PostgreSQL, políticas RLS, webhooks, SEO e integrações
4. `docs/DESIGN_SYSTEM.md` — tokens visuais, tipografia, componentes e guardrails estéticos

## 4. Mapa de Diretórios (Planejado)
- `docs/` — PRD, Arquitetura/DDL, Design System e Controle de Progresso
- `.agents/rules/` — regras persistentes de contexto do workspace
- `migration/` — extrator (`extract_legacy_data.py`), JSONs limpos (`migration/data/`) e mídias WebP (`migration/media/`)
- `src/app/` — rotas App Router (públicas, `/painel` anunciante, `/admin`, `/api/webhooks/...`) *(a criar na Fase 1/2)*
- `supabase/migrations/` — SQL versionado do schema e políticas RLS *(a criar na Fase 2)*

## 5. Regras Inegociáveis de Engenharia, Segurança & SEO
1. **RLS em 100% das tabelas:** nenhum dado privado (`contact_submissions`, `payment_events`, rascunhos, usuários) pode ser lido por `anon`. Anunciante só edita o próprio registro (`profile_id = auth.uid()`) e nunca altera `featured`, `plan_id` ou status de aprovação/assinatura.
2. **Curadoria antes da cobrança:** `draft` -> `pending_review` -> `approved_awaiting_payment` -> `published` (ou `Cortesia` via Admin). Webhook Mercado Pago valida assinatura HMAC + idempotência antes de publicar.
3. **Entitlements orientados a banco:** limites de fotos, vídeo, cupons, reviews e prioridade/Ads vêm de `plans.entitlements` (JSONB) com override manual opcional no anúncio/admin.
4. **Core Web Vitals ≥ 90 (Mobile & Desktop):** Server Components por padrão, `next/image` WebP/AVIF, vídeos YouTube/Vimeo via *lazy facade* (sem iframe pesado no load inicial), fontes via `next/font/google`, zero scripts bloqueantes.
5. **SEO Programático:** `Metadata` dinâmico, `sitemap.ts`, `robots.ts`, JSON-LD (`ProfessionalService`, `AggregateRating`, `BlogPosting`, `BreadcrumbList`).
6. **Estética Editorial Autoral (Light-first):** `#FAF8F5` + `#0F3D3E` + `#C58B3A`, `Fraunces` + `Plus Jakarta Sans`. **Proibido** visual roxo/neon genérico de IA.
7. **Sem alucinações, sem dados mock e sem código não testado:** nunca usar dados fictícios, mocks ou fallbacks simulados no código da aplicação (100% dados reais do Supabase); sempre atualizar `docs/PROGRESS.md` ao concluir cada marco com o que foi verificado.
