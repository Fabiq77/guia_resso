# PRD — Guia Comercial Ressonantes Quânticos (2027)

## 1. Visão Geral & Posicionamento
- **Produto:** Plataforma multissegmento com **curadoria por confiança** (*Guia Comercial Ressonantes Quânticos*), substituindo o legado WordPress/ListingHive (`ressonantes.site`).
- **Proposta de valor para o visitante:** Encontrar profissionais e negócios verificados a partir da sua **dor/necessidade** + categoria + localização (presencial ou online/mundial), com informações claras (valores, horários, registro profissional quando aplicável, avaliações verificadas, contato direto via WhatsApp).
- **Proposta de valor para o anunciante:** Retorno mensurável — presença forte no Google (SEO programático + JSON-LD), mini-site próprio de alta conversão, selo de curadoria, cupons, reviews verificados e painel com métricas reais de visualizações e cliques.
- **Base inicial migrada:** 26 anúncios + 25 perfis + 7 artigos de blog + páginas institucionais LGPD extraídos dos backups de 2022 e maio/2023 (com status inicial gerenciado pelo Admin como Cortesia/revisão).

---

## 2. Perfis de Usuário
1. **Visitante (Público):** Busca por necessidade/palavra-chave, navega por categorias e cidades, lê mini-sites e artigos do blog, resgata cupons, avalia profissionais (review verificado), envia contato no anúncio.
2. **Anunciante (`advertiser`):** Cria conta, preenche onboarding, monta/edita seu anúncio dentro dos limites do plano, envia para curadoria, realiza pagamento (recorrente ou avulso), acompanha métricas e responde avaliações.
3. **Administrador (`admin`):** Curadoria (aprova/reprova/pausa anúncios), gerencia categorias e campos dinâmicos, ajusta planos/entitlements, aplica Cortesias, modera reviews, cria campanhas de Ads internos, publica blog/cupons e analisa o funil completo no Analytics.

---

## 3. Categorias Iniciais & Campos Específicos por Segmento

### 8 Categorias Macro Iniciais (+ CRUD completo no Admin)
O Admin pode criar novas categorias, subcategorias, ícones, textos de SEO e editar a definição dos campos específicos de cada categoria (`field_schema` em JSONB).

| Categoria Macro | Exemplos de Segmentos | Campos Específicos Opcionais (`segment_fields`) |
| :--- | :--- | :--- |
| **Saúde & Terapias** | Terapias holísticas, psicologia, medicina, nutrição, odontologia | `registro_profissional` (CRP/CRM/CRO/CRN/CREFITO/ABRATH), `convenios`, `link_agendamento` |
| **Clínicas & Veterinária** | Clínicas médicas/odonto, hospitais e clínicas veterinárias, pet | `registro_rt` (CRM/CRMV), `plantao_24h`, `especialidades_clinica`, `link_agendamento` |
| **Advocacia & Jurídico** | Advogados, mediadores, consultoria jurídica | `oab_numero`, `oab_uf`, `areas_direito`, `primeira_consulta` |
| **Imóveis & Imobiliárias** | Imobiliárias, corretores, locação/venda | `creci`, `tipo_operacao` (venda/locação/temporada), `link_catalogo_imoveis` |
| **Beleza & Estética** | Salões, estética facial/corporal, barbearias | `link_agendamento`, `servicos_principais`, `atendimento_domicilio` |
| **Educação & Mentoria** | Professores particulares, cursos, idiomas, mentorias | `nivel_ensino`, `modalidade_aula` (individual/grupo), `aula_experimental` |
| **Comércio & Moda** | Lojas físicas, roupas, alimentos, produtos naturais | `link_catalogo`, `faz_entrega`, `horario_loja`, `formas_pagamento` |
| **Serviços & Consultoria** | Investimentos, marketing, TI, serviços gerais | `cnpj_mei`, `segmento_atendimento` (PF/PJ), `link_portfolio` |

### Campos Comuns a Todo Anúncio
- Título, slug SEO, resumo curto, descrição completa, profissão/especialidade principal
- Áreas de atuação / tags de dores atendidas (para busca por intenção)
- Modalidade de atendimento: `presencial`, `online`, `worldwide`
- Localização: País, Estado, Cidade, Bairro/Endereço opcional
- Faixa de valor / Valor da sessão (`session_price`), Horários de atendimento
- Contatos rastreados: WhatsApp, Telefone, E-mail público, Instagram, Site externo
- Mídia: Imagem de capa, galeria (limitada pelo plano), URLs de vídeo YouTube/Vimeo (e suporte preparado para vídeo direto no Storage futuro)

---

## 4. Planos, Entitlements & Cortesia
Todos os valores, nomes e permissões vivem na tabela `plans` (`entitlements` JSONB) e são **100% editáveis pelo Admin**, com suporte a **Cortesia / override manual** por anúncio.

| Recurso / Entitlement | Essencial (~R$ 39,90/mês) | Profissional (~R$ 69,90/mês) | Destaque (~R$ 119,90/mês) |
| :--- | :--- | :--- | :--- |
| Mini-site completo com SEO + WhatsApp rastreado | Sim | Sim | Sim |
| Limite de fotos na galeria (`max_photos`) | 5 | 12 | 20 |
| Vídeos no anúncio (`allow_video`, `max_videos`) | Não | Sim (até 2) | Sim (até 5) |
| Publicar Cupons (`allow_coupons`, `max_coupons`) | Não | Sim (até 2) | Sim (até 5) |
| Reviews verificados (`allow_reviews`) | Apenas leitura | Sim (convite + resposta) | Sim (convite + resposta) |
| Selo de Curadoria Verificada (`verified_badge`) | Básico | Destacado | Premium |
| Prioridade na busca + Ads internos (`search_boost`, `allow_ads`) | Padrão | Intermediária | Máxima + elegível a slots Destaque |
| Métricas no Dashboard (`analytics_level`) | Básicas (views + WhatsApp) | Completas (views, WhatsApp, redes, origem) | Completas + relatório de impressões Destaque |

---

## 5. Fluxo de Curadoria, Cobrança e Publicação (Mercado Pago)
1. **Cadastro & Onboarding:** Anunciante cria conta, vê explicação clara de como a plataforma funciona e preenche seu anúncio com **checklist de qualidade em tempo real** (foto nítida, descrição das dores que resolve, áreas de atuação, WhatsApp válido, valor/horários).
2. **Submissão (`pending_review`):** Anunciante escolhe o plano desejado e envia para análise. **Nenhuma cobrança acontece antes da aprovação** (evita estornos).
3. **Curadoria do Admin:**
   - **Aprovar para pagamento (`approved_awaiting_payment`):** Resend envia e-mail com link direto para o checkout do plano no painel.
   - **Aprovar como Cortesia (`published`):** Admin libera publicação imediata com prazo opcional (`courtesy_until`) — usado para os 26 migrados ou parceiros.
   - **Solicitar ajustes / Recusar (`changes_requested` / `rejected`):** Resend envia feedback objetivo do Admin para o anunciante corrigir.
4. **Checkout Mercado Pago (2 opções no painel):**
   - **Assinatura recorrente (Cartão):** Mercado Pago Preapproval (`monthly` / `quarterly` / `yearly`).
   - **Pagamento avulso por período (Pix ou Cartão):** Checkout Pro (`30`, `90` ou `365` dias). Cron/job diário envia lembrete por e-mail 5 dias antes do vencimento (`current_period_end`).
5. **Webhook & Publicação:** Webhook `/api/webhooks/mercadopago` valida assinatura HMAC + idempotência -> atualiza `subscriptions` -> publica anúncio (`published`) e envia confirmação por e-mail. Inadimplência/cancelamento ou vencimento move para `paused`/`expired` (sem apagar dados do cliente).

---

## 6. Reviews Verificados & Ads Internos (MVP vs. Fase 2)
- **Reviews Verificados (MVP):**
  - Visitante ou cliente convidado (via link único do anunciante) avalia de 1 a 5 estrelas + comentário, passando por **Cloudflare Turnstile** + **confirmação de e-mail por token** (evita spam/reviews falsos).
  - Review entra em `pending_moderation` -> Admin aprova -> aparece no mini-site e alimenta JSON-LD `AggregateRating`.
  - Anunciante (planos Profissional/Destaque) pode publicar 1 resposta oficial por review.
- **Ads Internos / Destaques (MVP):**
  - Anúncios do plano **Destaque** recebem prioridade natural na ordenação da Home, Categorias e `/ache-aqui`.
  - Tabela `featured_campaigns` permite ao Admin criar slots patrocinados (`home_top`, `category_banner`, `search_top`) com data início/fim e contabilização real de **impressões** e **cliques** (`analytics_events`).
  - *Fase 2:* Compra self-service de boost avulso pelo próprio anunciante.

---

## 7. Dashboards & Analytics

### Dashboard do Anunciante (`/painel`)
- Card de onboarding ("Como gerar clientes pelo Guia") + Barra de **Qualidade do Anúncio (0–100%)** com itens clicáveis.
- Editor do mini-site + upload de imagens com bloqueio real no frontend e backend conforme `max_photos` do plano.
- Status da curadoria, histórico de pagamentos, botão de upgrade/renovação e resposta a reviews.
- Métricas do anúncio (últimos 7/30/90 dias): visualizações da página, cliques no WhatsApp, cliques em site/Instagram, resgates/cliques em cupons, impressões/cliques em destaque.

### Painel Admin & Analytics Completo (`/admin`)
- **Analytics Executivo:** funil (`draft` -> `pending_review` -> `approved_awaiting_payment` -> `published`), receita confirmada & assinaturas ativas/a vencer, top anúncios por cliques no WhatsApp, top categorias, **ranking de termos buscados sem resultado** (para orientar SEO e captação de novos profissionais).
- **Gestão Operacional:** fila de aprovação de anúncios, CRUD de categorias & campos JSONB, CRUD de planos/entitlements, moderação de reviews, gestão de campanhas de Ads, cupons, editor de artigos do Blog e caixa de mensagens (`contact_submissions`).

---

## 8. Páginas Públicas & SEO Programático
- `/` — Home editorial (busca por dor/necessidade + categoria + cidade/online, categorias macro, destaques curados, como funciona para anunciantes, últimos artigos do blog).
- `/ache-aqui` — Diretório com filtros combinados em URL amigável e páginas programáticas SEO (`/categoria/[slug]`, `/categoria/[slug]/[estado]/[cidade]`).
- `/profissional/[slug]` — Mini-site completo do anunciante (galeria WebP, vídeo lazy, registro profissional, valores, horários, mapa/atendimento, cupons, reviews, WhatsApp rastreado + contato).
- `/blog` e `/blog/[slug]` — Artigos em Markdown/MDX com schema `BlogPosting` e CTA contextual para categorias relacionadas.
- `/cupons` — Vitrine de cupons ativos dos anunciantes.
- `/quero-ser-anunciante` — Página de conversão com comparativo dos 3 planos e FAQ.
- `/links`, `/contato`, `/termos-de-uso`, `/termos-de-adesao`, `/politicas-de-privacidade`, `/politica-de-cookies`.

---

## 9. Roadmap Futuro (Arquitetura Preparada, Fora do MVP)
1. **Orquestrador de Publicações (Meta API + WhatsApp):** fila de agendamentos (`social_posts_queue`) para publicar novos anunciantes/artigos no Instagram/Facebook e disparar alertas opt-in no WhatsApp.
2. **Concierge Inteligente:** assistente conversacional que entende a necessidade do visitante e recomenda profissionais publicados com base nas tags, localização e modalidade (usando busca híbrida no PostgreSQL).
