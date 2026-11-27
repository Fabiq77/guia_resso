# PROGRESS.md — Registro Vivo de Execução

> Atualize este arquivo ao final de cada bloco/fase antes de encerrar ou trocar de janela de contexto.

## Estado Atual
- **Fase atual:** Fase 2 concluída — pronto para conectar `.env.local` (Supabase) e iniciar **Fase 3** (Dashboard do Anunciante, Reviews e Pagamentos Mercado Pago)
- **Próximo passo:** Conectar projeto Supabase em `.env.local`, rodar `supabase/migrations/0001..0003` + `npm run seed:supabase`, e implementar **Fase 3**.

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
- [x] Migrations SQL (`0001_initial_schema.sql`, `0002_rls_and_storage.sql`, `0003_seed_categories_and_plans.sql`) com 13 tabelas, triggers de proteção, RLS e 3 buckets Storage
- [x] Helpers tipados (`database.ts`, `entitlements.ts`, `utils.ts`, clientes Supabase browser/server/admin) e seeder idempotente (`scripts/seed-supabase.ts`) criados
- [x] `npm run typecheck`, `npm run lint` e `npm run build` validados sem erros (`103 kB` First Load JS)

### Fase 2 — Site Público & SEO Programático
- [x] Camada unificada `src/lib/data/repository.ts` (Supabase ativo com fallback limpo para `migration/data/*.json` + `public/legacy-media/*.webp`)
- [x] Home editorial com busca por necessidade/categoria/localidade/modalidade, 8 categorias, destaques, curadoria e últimos artigos
- [x] Diretório `/ache-aqui` e rotas SEO programáticas `/categoria/[slug]` e `/categoria/[slug]/[estado]/[cidade]` com `BreadcrumbList` JSON-LD
- [x] Mini-site `/profissional/[slug]` com galeria WebP, `VideoFacade` lazy (YouTube/Vimeo), campos por segmento, cupons, reviews, WhatsApp rastreado e formulário de contato
- [x] Blog (`/blog`, `/blog/[slug]` com `BlogPosting` JSON-LD), `/cupons`, `/quero-ser-anunciante`, `/links`, `/contato` e páginas LGPD (`/termos-de-uso`, `/termos-de-adesao`, `/politicas-de-privacidade`, `/politica-de-cookies`)
- [x] `sitemap.ts`, `robots.ts`, `/api/analytics/event` e `/api/contact` com validação Zod + verificação Turnstile
- [x] `lint`, `build`, `typecheck` e verificação HTTP ao vivo em `http://localhost:3000` aprovados

### Fase 3 — Dashboard do Anunciante, Reviews & Pagamentos
- [ ] Auth Supabase + `/painel` (onboarding, checklist de qualidade, editor do anúncio, upload com trava do plano)
- [ ] Fluxo Mercado Pago (Assinatura recorrente + Pix/Cartão avulso) + `/api/webhooks/mercadopago` (HMAC + idempotência)
- [ ] E-mails transacionais Resend (aprovação, checkout, publicação, lembrete 5 dias, novo lead, review)
- [ ] Reviews verificados (Turnstile + token e-mail + moderação + resposta do anunciante)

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
