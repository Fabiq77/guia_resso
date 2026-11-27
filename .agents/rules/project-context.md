# Project Context Rule — Ressonantes Quânticos

Este workspace contém a nova plataforma **Guia Comercial Ressonantes Quânticos** (`Next.js App Router + TypeScript + Tailwind CSS + Supabase + Resend + Mercado Pago + Cloudflare Turnstile`, deploy comercial na **Vercel Pro** com DNS/Turnstile na **Cloudflare**).

## Regras Permanentes
1. **Leia `docs/PROGRESS.md` primeiro** antes de propor ou executar tarefas para manter continuidade entre janelas de contexto.
2. **Preserve a arquitetura e o schema definidos em `docs/PRD.md` e `docs/ARCHITECTURE.md`:**
   - Curadoria-first: `draft` -> `pending_review` -> `approved_awaiting_payment` -> `published` (ou `Cortesia` no Admin).
   - 8 categorias macro iniciais com campos específicos opcionais em JSONB + CRUD no Admin.
   - 3 planos com `entitlements` em JSONB no banco (`Essencial`, `Profissional`, `Destaque`) + override/Cortesia no Admin.
   - Reviews verificados + Ads internos (`featured_campaigns`) com rastreamento de impressões e cliques no MVP.
3. **Segurança obrigatória:** RLS ativo em todas as tabelas do Supabase; Zod + Cloudflare Turnstile em formulários/reviews; webhook Mercado Pago com verificação HMAC e idempotência; `service_role` restrito ao servidor.
4. **Identidade visual (`docs/DESIGN_SYSTEM.md`):** Light-first editorial (`#FAF8F5` fundo marfim, `#0F3D3E` azul-petróleo, `#C58B3A` ouro fosco, `Fraunces` + `Plus Jakarta Sans`). Nunca usar estética roxa/neon genérica.
5. **Performance & SEO:** Core Web Vitals ≥ 90 (Mobile e Desktop), `next/image` WebP/AVIF, vídeos via *lazy facade*, HTML SSR/ISR enxuto.
6. **Zero dados mock/fictícios:** todas as rotas e APIs consultam e gravam exclusivamente no Supabase real (sem arrays de exemplo ou respostas simuladas).
7. **Atualize `docs/PROGRESS.md`** ao finalizar cada bloco/fase registrando arquivos alterados e resultados reais dos testes.
