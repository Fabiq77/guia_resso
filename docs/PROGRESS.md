# PROGRESS.md — Registro Vivo de Execução

> Atualize este arquivo ao final de cada bloco/fase antes de encerrar ou trocar de janela de contexto.

## Estado Atual
- **Fase atual:** Fase 3 concluída — pronto para **Fase 4** (Painel Admin `/admin`, Moderação, Ads Internos & Analytics Executivo)
- **Próximo passo:** Abrir nova sessão (ou usar `/compact`) apontando para `c:\Users\Fabiana\resso\plataforma\` para implementar a **Fase 4** e a auditoria **Fase 5**.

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
- [ ] `/admin` (fila de curadoria, Cortesia manual, CRUD categorias/campos JSONB, CRUD planos/entitlements)
- [ ] Gestão de campanhas de Ads internos (`featured_campaigns`) com tracking de impressões/cliques
- [ ] Dashboard Analytics completo (funil, receita, top anúncios/categorias, buscas sem resultado)

### Fase 5 — Verificação Final, Core Web Vitals & Deploy
- [ ] `npm run lint && npm run typecheck && npm run build` passando sem erros
- [ ] Testes de isolamento RLS e webhook Mercado Pago Sandbox
- [ ] Auditoria Lighthouse Mobile & Desktop ≥ 90 (LCP < 2.5s, CLS < 0.1, INP < 200ms)
- [ ] Deploy comercial na Vercel Pro + DNS/Turnstile Cloudflare + Resend DNS verificados

---

## Session Handoff Log
- **2026-11-27 (Bloco 0):** Escopo completo fechado via `/grill-me`. Bloco 0 concluído em `c:\Users\Fabiana\resso\plataforma\`: documentação persistente criada, `26` anúncios + `25` perfis + `7` artigos + `7` páginas extraídos para `migration/data/`, `71/71` imagens recuperadas (incluindo espelhos `webp-express` de `others.zip`) e convertidas para WebP (`3,33 MB`, `0` faltantes) em `migration/media/`, e ~810 MB excedentes removidos de `backup-atual\` preservando apenas `backup_2023-05-25-...-db.gz`.
- **2026-11-27 (Fase 1):** Projeto Next.js `15.5.29` (App Router, TypeScript strict, Tailwind v4) criado com Design System editorial, 3 migrations SQL/RLS/Storage/Seed em `supabase/migrations/`, clientes Supabase, helpers de entitlements/qualidade e `scripts/seed-supabase.ts`. `typecheck`, `lint` e `build` passaram com sucesso.
- **2026-11-27 (Fase 2):** Site público completo construído com camada unificada Supabase + fallback local limpo (`migration/data/*.json` + `public/legacy-media/`), busca `/ache-aqui`, SEO programático (`/categoria/[slug]` e cidade), mini-sites `/profissional/[slug]` com `VideoFacade` e tracking, `/blog`, `/cupons`, `/quero-ser-anunciante`, páginas LGPD, `sitemap.xml`, `robots.txt` e APIs `/api/analytics/event` e `/api/contact`. `lint`, `build` e `typecheck` aprovados sem avisos.
- **2026-11-27 (Conexão Supabase + GitHub):** Migration `202611270004_grants.sql` aplicada; `npm run seed:supabase` populou `25` perfis, `26` anúncios, `7` artigos e mídias WebP no Storage; todo código mock/fallback removido (`repository.ts` e `/api/contact` 100% Supabase real); repositório isolado publicado em `https://github.com/Fabiq77/guia_resso.git`.
- **2026-11-27 (Fase 3):** Middleware Auth, `/entrar`, `/cadastrar`, Painel do Anunciante (`/painel`, `/painel/anuncio`, `/painel/midia`, `/painel/assinatura`, `/painel/avaliacoes`, `/painel/metricas`), Reviews verificados por token de e-mail, Resend transacional, Checkout + Webhook HMAC Mercado Pago e Cron de expiração implementados sem mocks. `lint`, `build`, `typecheck` e verificação HTTP ao vivo aprovados.
