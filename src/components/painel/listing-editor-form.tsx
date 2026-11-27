'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Category, Listing, Plan, PlanEntitlements } from '@/types/database';

interface ListingEditorFormProps {
  categories: Category[];
  plans: Plan[];
  initialListing: Listing | null;
  entitlements: PlanEntitlements;
}

export function ListingEditorForm({
  categories,
  plans,
  initialListing,
  entitlements,
}: ListingEditorFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialListing?.title ?? '');
  const [categoryId, setCategoryId] = useState(
    initialListing?.category_id ?? categories[0]?.id ?? ''
  );
  const [planId, setPlanId] = useState(
    initialListing?.plan_id ?? plans.find((p) => p.slug === 'profissional')?.id ?? plans[0]?.id ?? ''
  );
  const [profession, setProfession] = useState(initialListing?.profession ?? '');
  const [shortDescription, setShortDescription] = useState(
    initialListing?.short_description ?? ''
  );
  const [description, setDescription] = useState(initialListing?.description ?? '');
  const [practiceAreasText, setPracticeAreasText] = useState(
    (initialListing?.practice_areas ?? []).join(', ')
  );
  const [serviceMode, setServiceMode] = useState<string[]>(
    initialListing?.service_mode?.length ? initialListing.service_mode : ['online']
  );
  const [state, setState] = useState(initialListing?.state ?? '');
  const [city, setCity] = useState(initialListing?.city ?? '');
  const [sessionPrice, setSessionPrice] = useState(initialListing?.session_price ?? '');
  const [whatsapp, setWhatsapp] = useState(initialListing?.whatsapp ?? '');
  const [phone, setPhone] = useState(initialListing?.phone ?? '');
  const [publicEmail, setPublicEmail] = useState(initialListing?.public_email ?? '');
  const [instagramUrl, setInstagramUrl] = useState(initialListing?.instagram_url ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(initialListing?.website_url ?? '');
  const [videosText, setVideosText] = useState((initialListing?.video_urls ?? []).join('\n'));
  const [segmentFields, setSegmentFields] = useState<Record<string, string | boolean>>(
    initialListing?.segment_fields ?? {}
  );
  const [saving, setSaving] = useState<'draft' | 'review' | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId]
  );

  function toggleMode(mode: string) {
    setServiceMode((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  }

  async function submitAction(action: 'save_draft' | 'submit_review') {
    setSaving(action === 'save_draft' ? 'draft' : 'review');
    setFeedback(null);

    try {
      const practiceAreas = practiceAreasText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const videoUrls = videosText
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/painel/listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: initialListing?.id,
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
          session_price: sessionPrice,
          whatsapp,
          phone,
          public_email: publicEmail,
          instagram_url: instagramUrl,
          website_url: websiteUrl,
          video_urls: videoUrls,
          segment_fields: segmentFields,
          action,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        status?: string;
        quality_score?: number;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setFeedback({ type: 'err', msg: data.error || 'Não foi possível salvar.' });
        return;
      }

      setFeedback({
        type: 'ok',
        msg:
          action === 'submit_review'
            ? `Anúncio salvo (qualidade ${data.quality_score}%) e enviado para curadoria!`
            : `Rascunho salvo com sucesso (qualidade ${data.quality_score}%).`,
      });
      router.refresh();
    } catch {
      setFeedback({ type: 'err', msg: 'Erro de conexão ao salvar.' });
    } finally {
      setSaving(null);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-6 pt-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Título do anúncio / Nome profissional *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Dra. Marina Silva — Psicologia Clínica"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">Categoria *</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Plano pretendido (ativado após curadoria)
            </label>
            <select
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — R$ {(p.price_monthly_cents / 100).toFixed(2).replace('.', ',')}/mês
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Profissão / Especialidade principal
            </label>
            <input
              type="text"
              value={profession}
              onChange={(e) => setProfession(e.target.value)}
              placeholder="Ex.: Terapeuta Integrativa / Advogado Trabalhista"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Valor de referência / Sessão
            </label>
            <input
              type="text"
              value={sessionPrice}
              onChange={(e) => setSessionPrice(e.target.value)}
              placeholder="Ex.: R$ 220 ou Sob consulta"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">
            Resumo curto (aparece nos cards de busca)
          </label>
          <input
            type="text"
            maxLength={240}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Em 1 frase, qual dor ou necessidade você resolve?"
            className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">
            Descrição completa do atendimento
          </label>
          <textarea
            rows={6}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descreva sua abordagem, diferenciais, público atendido e como funciona a sessão..."
            className="w-full rounded-xl border border-hairline bg-canvas/50 p-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">
            Áreas de atuação / Dores atendidas (separadas por vírgula)
          </label>
          <input
            type="text"
            value={practiceAreasText}
            onChange={(e) => setPracticeAreasText(e.target.value)}
            placeholder="Ex.: Ansiedade, Terapia Sistêmica, Atendimento Infantil"
            className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
          />
        </div>

        {/* Modalidade e Localização */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <span className="mb-2 block text-xs font-medium text-ink-muted">Modalidade *</span>
            <div className="flex flex-wrap gap-2">
              {[
                ['online', 'Online'],
                ['presencial', 'Presencial'],
                ['worldwide', 'Mundial'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleMode(key)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    serviceMode.includes(key)
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-hairline bg-canvas text-ink-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">Estado</label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="Ex.: São Paulo"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">Cidade</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex.: Sorocaba"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        {/* Campos específicos da categoria (JSONB) */}
        {selectedCategory && selectedCategory.field_schema.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-hairline bg-canvas/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
              Campos específicos · {selectedCategory.name}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              {selectedCategory.field_schema.map((field) => {
                const val = segmentFields[field.key];
                if (field.type === 'boolean') {
                  return (
                    <label
                      key={field.key}
                      className="flex items-center gap-2.5 text-sm text-ink-strong sm:col-span-2"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) =>
                          setSegmentFields((prev) => ({ ...prev, [field.key]: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-hairline"
                      />
                      <span>{field.label}</span>
                    </label>
                  );
                }
                return (
                  <div key={field.key}>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      {field.label}
                    </label>
                    <input
                      type={field.type === 'url' ? 'url' : 'text'}
                      value={typeof val === 'string' ? val : ''}
                      onChange={(e) =>
                        setSegmentFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      placeholder={field.placeholder || ''}
                      className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm text-ink-strong focus:border-brand-primary focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Contatos */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              WhatsApp (com DDD)
            </label>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="(11) 99999-9999"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Telefone alternativo
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="(11) 3333-4444"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              E-mail público para leads
            </label>
            <input
              type="email"
              value={publicEmail}
              onChange={(e) => setPublicEmail(e.target.value)}
              placeholder="contato@seudominio.com"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">Instagram URL</label>
            <input
              type="url"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="https://instagram.com/seuperfil"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-ink-muted">Site externo</label>
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://seusite.com.br"
              className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
            />
          </div>
        </div>

        {/* Vídeos conforme entitlements */}
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">
            Links de Vídeo YouTube/Vimeo (1 por linha) —{' '}
            {entitlements.allow_video
              ? `seu plano permite até ${entitlements.max_videos}`
              : 'disponível a partir do plano Profissional'}
          </label>
          <textarea
            rows={2}
            disabled={!entitlements.allow_video}
            value={videosText}
            onChange={(e) => setVideosText(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full rounded-xl border border-hairline bg-canvas/50 p-3 text-sm text-ink-strong disabled:opacity-50 focus:border-brand-primary focus:bg-surface focus:outline-none"
          />
        </div>

        {feedback && (
          <p
            className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-status-success/30 bg-status-success/10 text-status-success'
                : 'border-status-danger/30 bg-status-danger/10 text-status-danger'
            }`}
          >
            {feedback.msg}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-3 border-t border-hairline pt-4">
          <Button
            variant="outline"
            disabled={saving !== null}
            onClick={() => submitAction('save_draft')}
          >
            {saving === 'draft' ? 'Salvando...' : 'Salvar Rascunho'}
          </Button>
          <Button
            variant="primary"
            disabled={saving !== null}
            onClick={() => submitAction('submit_review')}
          >
            {saving === 'review' ? 'Enviando...' : 'Enviar para Curadoria'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
