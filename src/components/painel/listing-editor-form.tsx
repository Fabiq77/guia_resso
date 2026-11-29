'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Circle,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { calculateListingQualityScore } from '@/lib/entitlements';
import { resolveCategoryPalette } from '@/lib/theme/category-palettes';
import type {
  Category,
  Listing,
  ListingVerification,
  MinisiteFaqItem,
  MinisiteServiceItem,
  MinisiteTemplate,
  Plan,
  PlanEntitlements,
} from '@/types/database';

interface ListingEditorFormProps {
  categories: Category[];
  plans: Plan[];
  initialListing: Listing | null;
  initialVerification: ListingVerification | null;
  entitlements: PlanEntitlements;
  preselectedPlanId?: string | null;
  initialStep?: number;
}

const STEPS = [
  { num: 1, label: 'Identidade' },
  { num: 2, label: 'Local & Segmento' },
  { num: 3, label: 'Mídia & Modelo' },
  { num: 4, label: 'Plano & Envio' },
];

const WEEKDAYS = [
  { key: 'mon', label: 'Segunda' },
  { key: 'tue', label: 'Terça' },
  { key: 'wed', label: 'Quarta' },
  { key: 'thu', label: 'Quinta' },
  { key: 'fri', label: 'Sexta' },
  { key: 'sat', label: 'Sábado' },
  { key: 'sun', label: 'Domingo' },
];

const TEMPLATE_OPTIONS: {
  key: MinisiteTemplate;
  name: string;
  desc: string;
}[] = [
  {
    key: 'spotlight_mosaic',
    name: 'Mosaico Curvo (Destaque)',
    desc: 'Mosaico 3 fotos + painel colorido na paleta da categoria.',
  },
  {
    key: 'editorial_authority',
    name: 'Editorial Autoridade',
    desc: 'Retrato em destaque, credenciais e foco em confiança profissional.',
  },
  {
    key: 'vitrine_showcase',
    name: 'Vitrine Comercial',
    desc: 'Capa panorâmica, vitrine de serviços e destaque para ofertas.',
  },
];

const LOCKED_PLAN_STATUSES = new Set([
  'approved_awaiting_payment',
  'published',
  'paused',
  'expired',
]);

export function ListingEditorForm({
  categories,
  plans,
  initialListing,
  initialVerification,
  entitlements,
  preselectedPlanId,
  initialStep = 1,
}: ListingEditorFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(initialStep);
  const [listingId, setListingId] = useState<string | undefined>(initialListing?.id);

  // Step 1
  const [title, setTitle] = useState(initialListing?.title ?? '');
  const [categoryId, setCategoryId] = useState(
    initialListing?.category_id ?? categories[0]?.id ?? ''
  );
  const [profession, setProfession] = useState(initialListing?.profession ?? '');
  const [shortDescription, setShortDescription] = useState(
    initialListing?.short_description ?? ''
  );
  const [description, setDescription] = useState(initialListing?.description ?? '');
  const [practiceAreas, setPracticeAreas] = useState<string[]>(
    initialListing?.practice_areas ?? []
  );
  const [areaInput, setAreaInput] = useState('');

  // Step 2
  const [serviceMode, setServiceMode] = useState<string[]>(
    initialListing?.service_mode?.length ? initialListing.service_mode : ['online']
  );
  const [state, setState] = useState(initialListing?.state ?? '');
  const [city, setCity] = useState(initialListing?.city ?? '');
  const [neighborhood, setNeighborhood] = useState(initialListing?.neighborhood ?? '');
  const [addressLine, setAddressLine] = useState(
    initialListing?.minisite_config?.address_line ?? ''
  );
  const [sessionPrice, setSessionPrice] = useState(initialListing?.session_price ?? '');
  const [businessHours, setBusinessHours] = useState<Record<string, string>>(
    initialListing?.business_hours ?? {}
  );
  const [segmentFields, setSegmentFields] = useState<Record<string, string | boolean>>(
    initialListing?.segment_fields ?? {}
  );

  // Step 3
  const [whatsapp, setWhatsapp] = useState(initialListing?.whatsapp ?? '');
  const [phone, setPhone] = useState(initialListing?.phone ?? '');
  const [publicEmail, setPublicEmail] = useState(initialListing?.public_email ?? '');
  const [instagramUrl, setInstagramUrl] = useState(initialListing?.instagram_url ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(initialListing?.website_url ?? '');
  const [coverUrl, setCoverUrl] = useState<string | null>(
    initialListing?.cover_image_url ?? null
  );
  const [galleryUrls, setGalleryUrls] = useState<string[]>(
    initialListing?.gallery_urls ?? []
  );
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [videosText, setVideosText] = useState((initialListing?.video_urls ?? []).join('\n'));
  const [minisiteTemplate, setMinisiteTemplate] = useState<MinisiteTemplate>(
    initialListing?.minisite_template ?? 'spotlight_mosaic'
  );
  const [tagline, setTagline] = useState(initialListing?.minisite_config?.tagline ?? '');
  const [ctaLabel, setCtaLabel] = useState(initialListing?.minisite_config?.cta_label ?? '');
  const [highlightsText, setHighlightsText] = useState(
    (initialListing?.minisite_config?.highlights ?? []).join('\n')
  );
  const [paymentMethodsText, setPaymentMethodsText] = useState(
    (initialListing?.minisite_config?.payment_methods ?? []).join(', ')
  );
  const [services, setServices] = useState<MinisiteServiceItem[]>(
    initialListing?.minisite_config?.services ?? []
  );
  const [faqs, setFaqs] = useState<MinisiteFaqItem[]>(
    initialListing?.minisite_config?.faqs ?? []
  );

  // Step 4
  const [planId, setPlanId] = useState(
    initialListing?.plan_id ??
      preselectedPlanId ??
      plans.find((p) => p.slug === 'profissional')?.id ??
      plans[0]?.id ??
      ''
  );
  const [docType, setDocType] = useState<'cpf' | 'cnpj'>(
    initialVerification?.document_type ?? 'cpf'
  );
  const [docNumber, setDocNumber] = useState(initialVerification?.document_number ?? '');
  const [registryCode, setRegistryCode] = useState(initialVerification?.registry_code ?? '');
  const [reviewerMessage, setReviewerMessage] = useState(
    initialVerification?.reviewer_message ?? ''
  );
  const [termsAccepted, setTermsAccepted] = useState(
    Boolean(initialListing?.terms_accepted_at)
  );

  const [saving, setSaving] = useState<'draft' | 'review' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId]
  );
  const categoryPalette = useMemo(
    () => resolveCategoryPalette(selectedCategory),
    [selectedCategory]
  );
  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === planId) ?? null,
    [plans, planId]
  );
  const effectiveAllowedTemplates: MinisiteTemplate[] = useMemo(() => {
    if (initialListing && LOCKED_PLAN_STATUSES.has(initialListing.status)) {
      return entitlements.allowed_templates ?? ['spotlight_mosaic'];
    }
    return selectedPlan?.entitlements?.allowed_templates ?? entitlements.allowed_templates ?? ['spotlight_mosaic'];
  }, [entitlements.allowed_templates, initialListing, selectedPlan]);

  const liveQuality = useMemo(
    () =>
      calculateListingQualityScore({
        cover_image_url: coverUrl,
        description,
        practice_areas: practiceAreas,
        service_mode: serviceMode,
        city,
        whatsapp,
        phone,
        session_price: sessionPrice,
        business_hours: businessHours,
      }),
    [
      businessHours,
      city,
      coverUrl,
      description,
      phone,
      practiceAreas,
      serviceMode,
      sessionPrice,
      whatsapp,
    ]
  );

  const isPlanLocked = Boolean(initialListing && LOCKED_PLAN_STATUSES.has(initialListing.status));
  const totalPhotosCount = (coverUrl ? 1 : 0) + galleryUrls.length;

  function toggleMode(mode: string) {
    setServiceMode((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  }

  function addPracticeArea() {
    const clean = areaInput.trim();
    if (!clean || practiceAreas.includes(clean)) return;
    setPracticeAreas((prev) => [...prev, clean].slice(0, 15));
    setAreaInput('');
  }

  function buildPayload(action: 'save_draft' | 'submit_review') {
    const videoUrls = videosText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const highlights = highlightsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    const paymentMethods = paymentMethodsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    return {
      id: listingId,
      title,
      category_id: categoryId,
      plan_id: planId || null,
      profession,
      short_description: shortDescription,
      description,
      practice_areas: practiceAreas,
      service_mode: serviceMode,
      country: 'Brasil',
      state,
      city,
      neighborhood,
      business_hours: businessHours,
      session_price: sessionPrice,
      whatsapp,
      phone,
      public_email: publicEmail,
      instagram_url: instagramUrl,
      website_url: websiteUrl,
      video_urls: videoUrls,
      segment_fields: segmentFields,
      minisite_template: minisiteTemplate,
      minisite_config: {
        tagline: tagline.trim() || undefined,
        cta_label: ctaLabel.trim() || undefined,
        address_line: addressLine.trim() || undefined,
        highlights,
        payment_methods: paymentMethods,
        services: services.filter((s) => s.name.trim()),
        faqs: faqs.filter((f) => f.question.trim() && f.answer.trim()),
        show_hours: true,
      },
      terms_accepted: termsAccepted,
      verification: {
        document_type: docType,
        document_number: docNumber,
        registry_code: registryCode,
        reviewer_message: reviewerMessage,
      },
      action,
    };
  }

  async function saveListing(
    action: 'save_draft' | 'submit_review',
    silent = false
  ): Promise<string | null> {
    setSaving(action === 'save_draft' ? 'draft' : 'review');
    if (!silent) setFeedback(null);

    try {
      const res = await fetch('/api/painel/listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload(action)),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        id?: string;
        status?: string;
        quality_score?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setFeedback({ type: 'err', msg: data.error || 'Não foi possível salvar.' });
        return null;
      }
      const savedId = data.id ?? listingId ?? null;
      if (savedId && !listingId) {
        setListingId(savedId);
      }
      if (!silent) {
        setFeedback({
          type: 'ok',
          msg:
            action === 'submit_review'
              ? `Enviado para curadoria com sucesso! Score de qualidade: ${data.quality_score ?? liveQuality.score}%.`
              : `Rascunho salvo! Score de qualidade: ${data.quality_score ?? liveQuality.score}%.`,
        });
        router.refresh();
      }
      return savedId;
    } catch {
      setFeedback({ type: 'err', msg: 'Erro de conexão ao salvar.' });
      return null;
    } finally {
      setSaving(null);
    }
  }

  async function handleGoToStep(targetStep: number) {
    if (targetStep > 1 && !listingId) {
      if (title.trim().length < 3 || !categoryId) {
        setFeedback({
          type: 'err',
          msg: 'Preencha ao menos o Título e a Categoria na Etapa 1 para continuar.',
        });
        return;
      }
      const savedId = await saveListing('save_draft', true);
      if (!savedId) return;
    }
    setStep(targetStep);
    setFeedback(null);
  }

  async function handleInlineUpload(file: File | undefined, asCover: boolean) {
    if (!file) return;
    let activeId: string | undefined = listingId;
    if (!activeId) {
      if (title.trim().length < 3 || !categoryId) {
        setFeedback({
          type: 'err',
          msg: 'Preencha o Título na Etapa 1 antes de enviar fotos.',
        });
        return;
      }
      const createdId = await saveListing('save_draft', true);
      if (!createdId) return;
      activeId = createdId;
    }

    setUploadingMedia(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('listing_id', activeId);
      fd.append('as_cover', String(asCover));
      fd.append('file', file);
      const res = await fetch('/api/painel/media', { method: 'POST', body: fd });
      const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !json.ok || !json.url) {
        setFeedback({ type: 'err', msg: json.error ?? 'Erro ao enviar imagem.' });
        return;
      }
      if (asCover || !coverUrl) {
        setCoverUrl(json.url);
      } else {
        setGalleryUrls((prev) => [...prev, json.url!]);
      }
      setFeedback({ type: 'ok', msg: 'Imagem enviada e otimizada.' });
    } catch {
      setFeedback({ type: 'err', msg: 'Erro no upload da foto.' });
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handleRemovePhoto(url: string) {
    if (!listingId) return;
    setUploadingMedia(true);
    try {
      const res = await fetch('/api/painel/media', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: listingId, url }),
      });
      if (res.ok) {
        if (coverUrl === url) {
          const next = galleryUrls[0] ?? null;
          setCoverUrl(next);
          setGalleryUrls((prev) => prev.slice(1));
        } else {
          setGalleryUrls((prev) => prev.filter((u) => u !== url));
        }
      }
    } finally {
      setUploadingMedia(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-8">
        {/* Stepper */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-hairline bg-surface p-2 sm:grid-cols-4">
          {STEPS.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => handleGoToStep(s.num)}
              className={`rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                step === s.num
                  ? 'bg-brand-primary text-white'
                  : 'text-ink-muted hover:bg-subtle hover:text-ink-strong'
              }`}
            >
              <span className="block text-[10px] opacity-80">Etapa {s.num}</span>
              <span>{s.label}</span>
            </button>
          ))}
        </div>

        {/* ETAPA 1 */}
        {step === 1 && (
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Nome / Título do Anúncio *
                  </label>
                  <input
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Dra. Helena Costa · Terapia Integrativa"
                    className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Categoria *
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedCategory && (
                <div
                  className="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs"
                  style={{
                    backgroundColor: categoryPalette.soft_bg,
                    borderColor: categoryPalette.border_tint,
                  }}
                >
                  <span className="font-medium text-ink-strong">
                    Paleta visual da categoria: <strong>{selectedCategory.name}</strong>
                  </span>
                  <span
                    className="h-4 w-4 rounded-full border border-white shadow-xs"
                    style={{ backgroundColor: categoryPalette.hero_bg }}
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Profissão / Especialidade principal
                </label>
                <input
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  placeholder="Ex.: Psicóloga Clínica CRP 06/12345"
                  className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Resumo curto (para cards e Google)
                </label>
                <input
                  maxLength={240}
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="Frase clara explicando quem você ajuda e como."
                  className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-ink-muted">
                    Descrição completa do trabalho *
                  </label>
                  <span className="text-[11px] text-ink-muted tabular-nums">
                    {description.trim().length}/120 mín.
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhe sua abordagem, dores que resolve, público atendido e diferenciais..."
                  className="w-full rounded-xl border border-hairline bg-canvas/60 p-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Áreas de atuação / Dores atendidas (adicione chips)
                </label>
                <div className="flex gap-2">
                  <input
                    value={areaInput}
                    onChange={(e) => setAreaInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addPracticeArea();
                      }
                    }}
                    placeholder="Ex.: Ansiedade, Terapia de Casal"
                    className="h-10 flex-1 rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                  />
                  <Button type="button" variant="outline" onClick={addPracticeArea}>
                    <Plus className="h-4 w-4" />
                    Adicionar
                  </Button>
                </div>
                {practiceAreas.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {practiceAreas.map((area) => (
                      <button
                        key={area}
                        type="button"
                        onClick={() =>
                          setPracticeAreas((prev) => prev.filter((a) => a !== area))
                        }
                        className="rounded-full border border-hairline bg-subtle px-3 py-1 text-xs font-medium text-ink-strong hover:border-status-danger/40 cursor-pointer"
                      >
                        {area} ×
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* ETAPA 2 */}
        {step === 2 && (
          <Card>
            <CardContent className="space-y-5 pt-6">
              <div>
                <p className="mb-2 text-xs font-medium text-ink-muted">Modalidade *</p>
                <div className="flex flex-wrap gap-3">
                  {[
                    { key: 'presencial', label: 'Presencial' },
                    { key: 'online', label: 'Online' },
                    { key: 'worldwide', label: 'Atendimento Mundial' },
                  ].map((m) => (
                    <label
                      key={m.key}
                      className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-canvas px-3 py-2 text-xs font-medium cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={serviceMode.includes(m.key)}
                        onChange={() => toggleMode(m.key)}
                        className="accent-brand-primary"
                      />
                      {m.label}
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">Estado</label>
                  <input
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="SP"
                    className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">Cidade</label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="São Paulo"
                    className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">Bairro</label>
                  <input
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Pinheiros"
                    className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Endereço completo (opcional)
                  </label>
                  <input
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="Rua..., nº..."
                    className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Faixa de valor / Sessão
                  </label>
                  <input
                    value={sessionPrice}
                    onChange={(e) => setSessionPrice(e.target.value)}
                    placeholder="Ex.: A partir de R$ 180"
                    className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                  />
                </div>
              </div>

              {/* Horários de atendimento */}
              <div className="space-y-2.5 border-t border-hairline pt-4">
                <p className="text-xs font-semibold text-ink-strong">
                  Horários de atendimento (exibidos no mini-site)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {WEEKDAYS.map((d) => (
                    <div key={d.key} className="flex items-center gap-2">
                      <span className="w-20 text-xs text-ink-muted">{d.label}</span>
                      <input
                        value={businessHours[d.key] ?? ''}
                        onChange={(e) =>
                          setBusinessHours((p) => ({ ...p, [d.key]: e.target.value }))
                        }
                        placeholder="09:00 - 18:00"
                        className="h-9 flex-1 rounded-lg border border-hairline bg-canvas/60 px-2.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Campos dinâmicos da categoria (suporte completo a text, url, boolean, select, required) */}
              {selectedCategory && selectedCategory.field_schema.length > 0 && (
                <div className="space-y-3 border-t border-hairline pt-4">
                  <p className="text-xs font-semibold text-ink-strong">
                    Informações específicas de {selectedCategory.name}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selectedCategory.field_schema.map((field) => (
                      <div key={field.key}>
                        <label className="mb-1 block text-xs font-medium text-ink-muted">
                          {field.label} {field.required ? '*' : ''}
                        </label>
                        {field.type === 'boolean' ? (
                          <label className="inline-flex h-10 items-center gap-2 text-xs text-ink-strong cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(segmentFields[field.key])}
                              onChange={(e) =>
                                setSegmentFields((p) => ({
                                  ...p,
                                  [field.key]: e.target.checked,
                                }))
                              }
                              className="accent-brand-primary"
                            />
                            Sim
                          </label>
                        ) : field.type === 'select' ? (
                          <select
                            required={field.required}
                            value={String(segmentFields[field.key] ?? '')}
                            onChange={(e) =>
                              setSegmentFields((p) => ({
                                ...p,
                                [field.key]: e.target.value,
                              }))
                            }
                            className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                          >
                            <option value="">Selecione...</option>
                            {(field.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={field.type === 'url' ? 'url' : 'text'}
                            required={field.required}
                            value={String(segmentFields[field.key] ?? '')}
                            onChange={(e) =>
                              setSegmentFields((p) => ({
                                ...p,
                                [field.key]: e.target.value,
                              }))
                            }
                            placeholder={field.placeholder ?? ''}
                            className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ETAPA 3 */}
        {step === 3 && (
          <div className="space-y-5">
            <Card>
              <CardContent className="space-y-4 pt-6">
                <p className="font-serif text-lg font-semibold text-ink-strong">
                  Contatos &amp; Redes Sociais
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      WhatsApp (com DDD)
                    </label>
                    <input
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Telefone fixo / secundário
                    </label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      E-mail público
                    </label>
                    <input
                      type="email"
                      value={publicEmail}
                      onChange={(e) => setPublicEmail(e.target.value)}
                      className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Instagram (URL)
                    </label>
                    <input
                      type="url"
                      value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                      placeholder="https://instagram.com/..."
                      className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Site externo (URL)
                    </label>
                    <input
                      type="url"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://..."
                      className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Mídia Inline */}
            <Card>
              <CardContent className="space-y-4 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-serif text-lg font-semibold text-ink-strong">
                      Fotos do Mini-Site
                    </p>
                    <p className="text-xs text-ink-muted tabular-nums">
                      {totalPhotosCount} de {entitlements.max_photos} fotos usadas no plano
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-primary px-3 text-xs font-semibold text-white cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingMedia ? 'Enviando...' : 'Subir Capa'}
                      <input
                        type="file"
                        accept="image/webp,image/jpeg,image/png,image/avif"
                        className="hidden"
                        disabled={uploadingMedia}
                        onChange={(e) => handleInlineUpload(e.target.files?.[0], true)}
                      />
                    </label>
                    <label className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 text-xs font-semibold text-ink-strong cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      Subir Galeria
                      <input
                        type="file"
                        accept="image/webp,image/jpeg,image/png,image/avif"
                        className="hidden"
                        disabled={uploadingMedia}
                        onChange={(e) => handleInlineUpload(e.target.files?.[0], false)}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[coverUrl, ...galleryUrls]
                    .filter((u): u is string => Boolean(u))
                    .map((imgUrl, idx) => (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className="relative aspect-[16/10] overflow-hidden rounded-xl border border-hairline bg-subtle"
                      >
                        <Image
                          src={imgUrl}
                          alt={`Foto ${idx + 1}`}
                          fill
                          sizes="220px"
                          className="object-cover"
                        />
                        {imgUrl === coverUrl && (
                          <span className="absolute left-2 top-2 rounded-full bg-brand-primary px-2 py-0.5 text-[10px] font-semibold text-white">
                            Capa
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(imgUrl)}
                          className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface/90 text-status-danger shadow-xs cursor-pointer"
                          title="Remover foto"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Vídeos YouTube / Vimeo (1 URL por linha · máx. {entitlements.max_videos})
                  </label>
                  <textarea
                    rows={2}
                    disabled={!entitlements.allow_video}
                    value={videosText}
                    onChange={(e) => setVideosText(e.target.value)}
                    placeholder={
                      entitlements.allow_video
                        ? 'https://www.youtube.com/watch?v=...'
                        : 'Disponível nos planos Profissional e Destaque'
                    }
                    className="w-full rounded-xl border border-hairline bg-canvas/60 p-3 text-xs"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Seletor de Modelo de Mini-Site + Conteúdo Rico */}
            <Card>
              <CardContent className="space-y-4 pt-6">
                <p className="font-serif text-lg font-semibold text-ink-strong">
                  Modelo do Mini-Site &amp; Conteúdo Rico
                </p>

                <div className="grid gap-3 sm:grid-cols-3">
                  {TEMPLATE_OPTIONS.map((tpl) => {
                    const allowed = effectiveAllowedTemplates.includes(tpl.key);
                    const active = minisiteTemplate === tpl.key;
                    return (
                      <button
                        key={tpl.key}
                        type="button"
                        disabled={!allowed}
                        onClick={() => allowed && setMinisiteTemplate(tpl.key)}
                        className={`rounded-2xl border p-3.5 text-left transition-colors ${
                          active
                            ? 'border-brand-primary bg-brand-primary/5 ring-1 ring-brand-primary/30'
                            : 'border-hairline bg-canvas'
                        } ${allowed ? 'cursor-pointer' : 'opacity-55 cursor-not-allowed'}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="h-3 w-8 rounded-full"
                            style={{ backgroundColor: categoryPalette.hero_bg }}
                          />
                          {!allowed && <Lock className="h-3.5 w-3.5 text-ink-muted" />}
                        </div>
                        <p className="mt-2 font-serif text-sm font-semibold text-ink-strong">
                          {tpl.name}
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                          {tpl.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Subtítulo / Tagline de destaque
                    </label>
                    <input
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="Ex.: Atendimento acolhedor e baseado em evidências"
                      className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Texto do botão WhatsApp
                    </label>
                    <input
                      value={ctaLabel}
                      onChange={(e) => setCtaLabel(e.target.value)}
                      placeholder="Chamar no WhatsApp"
                      className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Diferenciais (1 por linha)
                    </label>
                    <textarea
                      rows={3}
                      value={highlightsText}
                      onChange={(e) => setHighlightsText(e.target.value)}
                      placeholder={'Atendimento humanizado\nEmite recibo para reembolso'}
                      className="w-full rounded-xl border border-hairline bg-canvas/60 p-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Formas de pagamento (separadas por vírgula)
                    </label>
                    <input
                      value={paymentMethodsText}
                      onChange={(e) => setPaymentMethodsText(e.target.value)}
                      placeholder="Pix, Cartão de Crédito, Transferência"
                      className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                    />
                  </div>
                </div>

                {/* Serviços estruturados */}
                <div className="space-y-2 border-t border-hairline pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-strong">
                      Serviços ou Produtos em destaque
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setServices((p) => [
                          ...p,
                          { name: '', price: '', duration: '', description: '' },
                        ])
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Adicionar serviço
                    </Button>
                  </div>
                  {services.map((srv, idx) => (
                    <div
                      key={idx}
                      className="grid gap-2 rounded-xl border border-hairline bg-canvas p-2.5 sm:grid-cols-12"
                    >
                      <input
                        value={srv.name}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it))
                          )
                        }
                        placeholder="Nome do serviço"
                        className="h-9 rounded-lg border border-hairline bg-surface px-2.5 text-xs sm:col-span-5"
                      />
                      <input
                        value={srv.price ?? ''}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((it, i) => (i === idx ? { ...it, price: e.target.value } : it))
                          )
                        }
                        placeholder="Valor"
                        className="h-9 rounded-lg border border-hairline bg-surface px-2.5 text-xs sm:col-span-3"
                      />
                      <input
                        value={srv.duration ?? ''}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((it, i) =>
                              i === idx ? { ...it, duration: e.target.value } : it
                            )
                          )
                        }
                        placeholder="Duração"
                        className="h-9 rounded-lg border border-hairline bg-surface px-2.5 text-xs sm:col-span-3"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setServices((p) => p.filter((_, i) => i !== idx))}
                        className="text-status-danger sm:col-span-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>

                {/* FAQs */}
                <div className="space-y-2 border-t border-hairline pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-strong">
                      Perguntas Frequentes (FAQ com SEO no Google)
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setFaqs((p) => [...p, { question: '', answer: '' }])}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Adicionar pergunta
                    </Button>
                  </div>
                  {faqs.map((f, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-xl border border-hairline bg-canvas p-2.5"
                    >
                      <input
                        value={f.question}
                        onChange={(e) =>
                          setFaqs((p) =>
                            p.map((it, i) =>
                              i === idx ? { ...it, question: e.target.value } : it
                            )
                          )
                        }
                        placeholder="Pergunta"
                        className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                      />
                      <div className="flex gap-2">
                        <input
                          value={f.answer}
                          onChange={(e) =>
                            setFaqs((p) =>
                              p.map((it, i) =>
                                i === idx ? { ...it, answer: e.target.value } : it
                              )
                            )
                          }
                          placeholder="Resposta objetiva"
                          className="h-9 flex-1 rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setFaqs((p) => p.filter((_, i) => i !== idx))}
                          className="text-status-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ETAPA 4 */}
        {step === 4 && (
          <Card>
            <CardContent className="space-y-5 pt-6">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Plano pretendido (cobrado apenas após aprovação na curadoria)
                </label>
                {isPlanLocked ? (
                  <div className="rounded-xl border border-hairline bg-canvas p-3 text-xs text-ink-muted">
                    Plano atual: <strong className="text-ink-strong">{selectedPlan?.name}</strong>.
                    Para alterar de plano após aprovação, acesse{' '}
                    <Link href="/painel/assinatura" className="font-semibold text-brand-primary underline">
                      Plano &amp; Pagamento
                    </Link>
                    .
                  </div>
                ) : (
                  <select
                    value={planId}
                    onChange={(e) => setPlanId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-hairline bg-canvas/60 px-3 text-sm"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — R$ {(p.price_monthly_cents / 100).toFixed(2)}/mês
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-3 rounded-2xl border border-hairline bg-canvas p-4">
                <p className="text-xs font-semibold text-ink-strong">
                  Dados de Verificação para Curadoria (Privado · LGPD)
                </p>
                <p className="text-[11px] text-ink-muted">
                  Estes dados nunca ficam visíveis ao público no mini-site — são usados apenas pela equipe de curadoria para validar sua identidade profissional.
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-muted">Documento</label>
                    <select
                      value={docType}
                      onChange={(e) => setDocType(e.target.value as 'cpf' | 'cnpj')}
                      className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                    >
                      <option value="cpf">CPF</option>
                      <option value="cnpj">CNPJ</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-muted">
                      Número CPF/CNPJ
                    </label>
                    <input
                      value={docNumber}
                      onChange={(e) => setDocNumber(e.target.value)}
                      placeholder="Somente números"
                      className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-ink-muted">
                      Registro de conselho (se aplicável)
                    </label>
                    <input
                      value={registryCode}
                      onChange={(e) => setRegistryCode(e.target.value)}
                      placeholder="CRP / OAB / CRECI / CRM"
                      className="h-9 w-full rounded-lg border border-hairline bg-surface px-2.5 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-ink-muted">
                    Observação para a curadoria (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={reviewerMessage}
                    onChange={(e) => setReviewerMessage(e.target.value)}
                    placeholder="Links de referência, formação ou observações para agilizar sua aprovação."
                    className="w-full rounded-lg border border-hairline bg-surface p-2.5 text-xs"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-hairline bg-surface p-3 text-xs text-ink-strong cursor-pointer">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-brand-primary"
                />
                <span>
                  Li e concordo com os{' '}
                  <Link href="/termos-de-adesao" target="_blank" className="text-brand-primary underline">
                    Termos de Adesão
                  </Link>{' '}
                  e a{' '}
                  <Link
                    href="/politicas-de-privacidade"
                    target="_blank"
                    className="text-brand-primary underline"
                  >
                    Política de Privacidade
                  </Link>{' '}
                  e declaro serem verdadeiras as informações fornecidas.
                </span>
              </label>
            </CardContent>
          </Card>
        )}

        {feedback && (
          <p
            className={`rounded-xl border px-4 py-3 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-status-success/30 bg-status-success/10 text-status-success'
                : 'border-status-danger/30 bg-status-danger/10 text-status-danger'
            }`}
          >
            {feedback.msg}
          </p>
        )}

        {/* Barra de Navegação do Wizard */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => handleGoToStep(step - 1)}
              >
                Voltar
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={saving !== null}
              onClick={() => saveListing('save_draft')}
            >
              {saving === 'draft' ? 'Salvando...' : 'Salvar rascunho'}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {step < 4 ? (
              <Button
                type="button"
                disabled={saving !== null}
                onClick={() => handleGoToStep(step + 1)}
              >
                Próxima etapa
              </Button>
            ) : (
              <Button
                type="button"
                disabled={saving !== null}
                onClick={() => saveListing('submit_review')}
              >
                <Sparkles className="h-4 w-4" />
                {saving === 'review' ? 'Enviando...' : 'Enviar para Curadoria'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Painel Lateral de Score em Tempo Real */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 space-y-4">
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="flex items-center justify-between">
                <p className="font-serif text-lg font-semibold text-ink-strong">
                  Score de Qualidade
                </p>
                <span className="text-xl font-semibold text-brand-primary tabular-nums">
                  {liveQuality.score}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full rounded-full bg-brand-primary transition-all"
                  style={{ width: `${liveQuality.score}%` }}
                />
              </div>
              <ul className="space-y-2 text-xs">
                {liveQuality.items.map((it) => (
                  <li key={it.key} className="flex items-start gap-2">
                    {it.passed ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-success" />
                    ) : (
                      <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted/50" />
                    )}
                    <span className={it.passed ? 'text-ink-strong' : 'text-ink-muted'}>
                      {it.label}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </aside>
    </div>
  );
}
