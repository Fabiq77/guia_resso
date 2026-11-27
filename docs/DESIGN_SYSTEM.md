# Design System — Guia Comercial Ressonantes Quânticos

## 1. Direção Estética (Anti-Genérico de IA)
- **Conceito:** *Editorial Confiável & Autoral (Light-first)* — transmite credibilidade para todos os segmentos (saúde, direito, imóveis, comércio, estética, educação) sem cair em gradientes roxos/neon ou cards escuros genéricos.
- **Princípios:**
  - Respiro editorial generoso e hierarquia tipográfica clara.
  - Contraste mínimo WCAG AA (≥ 4.5:1 em texto normal, ≥ 3:1 em textos grandes e ícones de UI).
  - Microinterações leves exclusivas em `transform` e `opacity` (GPU, sem animar `width`/`height`/`top` para manter CLS = 0).
  - Glassmorphism **cirúrgico**: usado apenas em barra de busca flutuante/sticky header (`bg-[#FAF8F5]/85 backdrop-blur-md border-[#E7E2D8]`).

---

## 2. Paleta de Cores (Tokens CSS / Tailwind)

| Token | Hex | Uso Principal |
| :--- | :--- | :--- |
| `--bg-canvas` | `#FAF8F5` | Fundo principal da página (Marfim Quente) |
| `--bg-surface` | `#FFFFFF` | Cards de anúncios, formulários, modais e painéis |
| `--bg-subtle` | `#F2EEE7` | Fundos secundários, tags neutras, seções alternadas |
| `--border-hairline` | `#E7E2D8` | Bordas sutis de cards e divisórias |
| `--brand-primary` | `#0F3D3E` | Azul-Petróleo Profundo — botões primários, links fortes, cabeçalhos de destaque |
| `--brand-primary-hover` | `#0A2C2D` | Hover do primário |
| `--brand-accent` | `#C58B3A` | Ouro Fosco — selo de curadoria verificada, estrelas de review, badge Destaque |
| `--ink-strong` | `#161A1D` | Títulos e texto principal |
| `--ink-muted` | `#525B63` | Subtítulos, metadados, labels secundários |
| `--status-success` | `#1E6F50` | Publicado, aprovado, disponível |
| `--status-warning` | `#B26A1D` | Pendente de pagamento, aguardando revisão |
| `--status-danger` | `#A6342F` | Recusado, expirado, erros de validação |

---

## 3. Tipografia (`next/font/google`)
- **Títulos & Editorial (`--font-serif`):** `Fraunces` (pesos `500`, `600`, `700`) — dá personalidade autoral aos `h1` e `h2` públicos.
- **Interface & Corpo (`--font-sans`):** `Plus Jakarta Sans` (pesos `400`, `500`, `600`, `700`) — alta legibilidade em filtros, formulários, mini-sites e tabelas de dashboard.
- **Números & Métricas:** aplicar `tabular-nums` em preços de planos, notas de reviews e contadores do Analytics.

---

## 4. Padrões de Componentes (Público + Painéis)
- **Card de Anúncio:** foto 16:10 (`next/image` WebP com `sizes` exato), badge discreto da categoria, selo de curadoria (quando aplicável), título, profissão, cidade/online (máx. 2–3 badges para não poluir), nota média e CTA claro.
- **Mini-site do Profissional (`/profissional/[slug]`):**
  - Coluna principal: galeria limpa, resumo da abordagem/dores atendidas, descrição completa, registro profissional (ex.: OAB/CRECI/CRP), vídeo em `VideoFacade` lazy e bloco de Reviews Verificados.
  - Barra lateral fixa (sticky desktop / barra inferior móvel): valor da sessão/faixa, horários, botão primário WhatsApp (`#0F3D3E`, evento rastreado) e botão secundário para formulário rápido.
- **Dashboards (`/painel` e `/admin`):** layout limpo em `#FAF8F5` + cards `#FFFFFF` com borda `1px solid #E7E2D8`, sidebar responsiva, feedback explícito de limite de fotos do plano e gráficos leves em SVG/CSS sem bibliotecas gigantes que inflam o bundle.
