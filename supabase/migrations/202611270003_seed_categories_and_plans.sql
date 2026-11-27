-- Migration 0003: Seed 8 macro categories (with dynamic JSONB field schemas) and 3 plans

INSERT INTO public.categories (name, slug, description, seo_title, seo_description, icon, field_schema, sort_order, active)
VALUES
  (
    'Saúde & Terapias',
    'saude-e-terapias',
    'Terapeutas integrativos, psicólogos, médicos, nutricionistas e profissionais dedicados ao equilíbrio físico, mental e emocional.',
    'Saúde e Terapias | Guia Ressonantes Quânticos',
    'Encontre terapeutas, psicólogos e profissionais de saúde com curadoria por confiança, atendimento presencial ou online.',
    'heart-pulse',
    '[
      {"key":"registro_profissional","label":"Registro Profissional (CRP, CRM, CRO, CRN, ABRATH)","type":"text","placeholder":"Ex.: CRP 06/123456","required":false},
      {"key":"convenios","label":"Aceita convênios ou reembolso?","type":"text","placeholder":"Ex.: Particular / Reembolso","required":false},
      {"key":"link_agendamento","label":"Link de agendamento online","type":"url","placeholder":"https://...","required":false}
    ]'::jsonb,
    1,
    true
  ),
  (
    'Clínicas & Veterinária',
    'clinicas-e-veterinaria',
    'Clínicas multidisciplinares, odontológicas, hospitais veterinários e cuidados especializados para pessoas e pets.',
    'Clínicas e Veterinária | Guia Ressonantes Quânticos',
    'Clínicas médicas, odontológicas e veterinárias selecionadas com atendimento humanizado.',
    'stethoscope',
    '[
      {"key":"registro_rt","label":"Registro do Responsável Técnico (CRM/CRMV/CRO)","type":"text","placeholder":"Ex.: CRMV-SP 12345","required":false},
      {"key":"plantao_24h","label":"Atendimento 24h / Emergência","type":"boolean","required":false},
      {"key":"especialidades_clinica","label":"Especialidades da clínica","type":"text","placeholder":"Ex.: Clínica geral, cirurgia, exames","required":false},
      {"key":"link_agendamento","label":"Link de agendamento","type":"url","placeholder":"https://...","required":false}
    ]'::jsonb,
    2,
    true
  ),
  (
    'Advocacia & Jurídico',
    'advocacia-e-juridico',
    'Advogados, mediadores e consultorias jurídicas atuando com ética, clareza e transparência.',
    'Advocacia e Jurídico | Guia Ressonantes Quânticos',
    'Advogados e consultores jurídicos verificados com atendimento presencial ou online.',
    'scale',
    '[
      {"key":"oab_numero","label":"Número OAB","type":"text","placeholder":"Ex.: OAB/SP 123.456","required":false},
      {"key":"areas_direito","label":"Áreas de atuação jurídica","type":"text","placeholder":"Ex.: Família, Cível, Trabalhista, Empresarial","required":false},
      {"key":"primeira_consulta","label":"Formato da 1ª consulta","type":"text","placeholder":"Ex.: Online 45 min","required":false}
    ]'::jsonb,
    3,
    true
  ),
  (
    'Imóveis & Imobiliárias',
    'imoveis-e-imobiliarias',
    'Imobiliárias, corretores e proprietários oferecendo imóveis para compra, venda, locação ou temporada.',
    'Imóveis e Imobiliárias | Guia Ressonantes Quânticos',
    'Imobiliárias e corretores com curadoria para venda, locação e temporada.',
    'building-2',
    '[
      {"key":"creci","label":"CRECI","type":"text","placeholder":"Ex.: CRECI-SP 123456-F","required":false},
      {"key":"tipo_operacao","label":"Operações atendidas","type":"text","placeholder":"Venda, Locação, Temporada","required":false},
      {"key":"link_catalogo_imoveis","label":"Link do catálogo de imóveis","type":"url","placeholder":"https://...","required":false}
    ]'::jsonb,
    4,
    true
  ),
  (
    'Beleza & Estética',
    'beleza-e-estetica',
    'Clínicas de estética, salões de beleza, cuidados integrativos e bem-estar estético.',
    'Beleza e Estética | Guia Ressonantes Quânticos',
    'Profissionais e espaços de beleza e estética curados para atendimento de confiança.',
    'sparkles',
    '[
      {"key":"servicos_principais","label":"Principais procedimentos","type":"text","placeholder":"Ex.: Estética facial, drenagem, visagismo","required":false},
      {"key":"atendimento_domicilio","label":"Atende a domicílio?","type":"boolean","required":false},
      {"key":"link_agendamento","label":"Link de agenda","type":"url","placeholder":"https://...","required":false}
    ]'::jsonb,
    5,
    true
  ),
  (
    'Educação & Mentoria',
    'educacao-e-mentoria',
    'Professores particulares, idiomas, mentorias profissionais e desenvolvimento humano.',
    'Educação e Mentoria | Guia Ressonantes Quânticos',
    'Professores, cursos e mentores para aulas particulares ou em grupo, presenciais ou online.',
    'graduation-cap',
    '[
      {"key":"nivel_ensino","label":"Público / Nível","type":"text","placeholder":"Ex.: Infantil, Adulto, Corporativo","required":false},
      {"key":"modalidade_aula","label":"Formato","type":"text","placeholder":"Individual / Grupo","required":false},
      {"key":"aula_experimental","label":"Oferece aula experimental?","type":"boolean","required":false}
    ]'::jsonb,
    6,
    true
  ),
  (
    'Comércio & Moda',
    'comercio-e-moda',
    'Lojas físicas e online, vestuário, alimentação saudável e produtos autorais.',
    'Comércio e Moda | Guia Ressonantes Quânticos',
    'Lojas, marcas e comércios selecionados com atendimento direto e catálogo.',
    'shopping-bag',
    '[
      {"key":"link_catalogo","label":"Link da loja / catálogo","type":"url","placeholder":"https://...","required":false},
      {"key":"faz_entrega","label":"Faz entrega / envio nacional?","type":"boolean","required":false},
      {"key":"formas_pagamento","label":"Formas de pagamento aceitas","type":"text","placeholder":"Pix, Cartão, Dinheiro","required":false}
    ]'::jsonb,
    7,
    true
  ),
  (
    'Serviços & Consultoria',
    'servicos-e-consultoria',
    'Consultores financeiros, tecnologia, marketing, contabilidade e serviços especializados para pessoas e empresas.',
    'Serviços e Consultoria | Guia Ressonantes Quânticos',
    'Prestadores de serviços e consultores confiáveis para sua empresa ou vida pessoal.',
    'briefcase',
    '[
      {"key":"segmento_atendimento","label":"Público atendido","type":"text","placeholder":"Pessoa Física / Empresas (PJ)","required":false},
      {"key":"cnpj_mei","label":"CNPJ / MEI (opcional)","type":"text","placeholder":"00.000.000/0001-00","required":false},
      {"key":"link_portfolio","label":"Link de portfólio","type":"url","placeholder":"https://...","required":false}
    ]'::jsonb,
    8,
    true
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.plans (name, slug, description, price_monthly_cents, price_quarterly_cents, price_yearly_cents, entitlements, highlighted, sort_order, active)
VALUES
  (
    'Essencial',
    'essencial',
    'Presença profissional organizada com mini-site, SEO no Google e botão de WhatsApp rastreado.',
    3990,
    10990,
    39900,
    '{
      "max_photos": 5,
      "allow_video": false,
      "max_videos": 0,
      "allow_coupons": false,
      "max_coupons": 0,
      "allow_reviews": false,
      "verified_badge": "standard",
      "search_boost": 0,
      "allow_ads": false,
      "analytics_level": "basic"
    }'::jsonb,
    false,
    1,
    true
  ),
  (
    'Profissional',
    'profissional',
    'Mini-site completo com vídeo, cupons, avaliações verificadas, selo de curadoria e métricas detalhadas.',
    6990,
    18990,
    69900,
    '{
      "max_photos": 12,
      "allow_video": true,
      "max_videos": 2,
      "allow_coupons": true,
      "max_coupons": 2,
      "allow_reviews": true,
      "verified_badge": "verified",
      "search_boost": 20,
      "allow_ads": false,
      "analytics_level": "full"
    }'::jsonb,
    true,
    2,
    true
  ),
  (
    'Destaque',
    'destaque',
    'Máxima visibilidade na Home e na busca, até 20 fotos, 5 vídeos, cupons e elegibilidade a campanhas internas.',
    11990,
    32990,
    119900,
    '{
      "max_photos": 20,
      "allow_video": true,
      "max_videos": 5,
      "allow_coupons": true,
      "max_coupons": 5,
      "allow_reviews": true,
      "verified_badge": "premium",
      "search_boost": 50,
      "allow_ads": true,
      "analytics_level": "full"
    }'::jsonb,
    false,
    3,
    true
  )
ON CONFLICT (slug) DO NOTHING;
