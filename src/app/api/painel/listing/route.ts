import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendListingSubmittedEmail } from '@/lib/email/resend';
import { calculateListingQualityScore, resolveListingEntitlements } from '@/lib/entitlements';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { extractWhatsappDigits, slugify } from '@/lib/utils';
import { minisiteTemplateEnum } from '@/lib/validation/entitlements';
import type { CategoryFieldDef, Plan, PlanEntitlements } from '@/types/database';

const minisiteConfigSchema = z
  .object({
    tagline: z.string().trim().max(180).optional(),
    cta_label: z.string().trim().max(60).optional(),
    address_line: z.string().trim().max(220).optional(),
    highlights: z.array(z.string().trim().min(1).max(100)).max(8).optional(),
    services: z
      .array(
        z.object({
          name: z.string().trim().min(1).max(100),
          price: z.string().trim().max(40).optional(),
          duration: z.string().trim().max(40).optional(),
          description: z.string().trim().max(240).optional(),
        })
      )
      .max(12)
      .optional(),
    faqs: z
      .array(
        z.object({
          question: z.string().trim().min(3).max(180),
          answer: z.string().trim().min(3).max(600),
        })
      )
      .max(10)
      .optional(),
    payment_methods: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
    show_hours: z.boolean().optional(),
  })
  .default({});

const verificationSchema = z
  .object({
    document_type: z.enum(['cpf', 'cnpj']).nullable().optional(),
    document_number: z.string().trim().max(30).optional().default(''),
    registry_code: z.string().trim().max(80).optional().default(''),
    reviewer_message: z.string().trim().max(1000).optional().default(''),
  })
  .optional();

const listingPayloadSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3, 'Título precisa ter ao menos 3 caracteres').max(140),
  category_id: z.string().uuid('Selecione uma categoria'),
  plan_id: z.string().uuid().optional().nullable(),
  profession: z.string().trim().max(100).optional().default(''),
  short_description: z.string().trim().max(240).optional().default(''),
  description: z.string().trim().max(8000).optional().default(''),
  practice_areas: z.array(z.string().trim().min(1).max(60)).max(15).default([]),
  service_mode: z
    .array(z.enum(['online', 'presencial', 'worldwide']))
    .min(1, 'Escolha ao menos 1 modalidade'),
  country: z.string().trim().max(60).default('Brasil'),
  state: z.string().trim().max(60).optional().default(''),
  city: z.string().trim().max(80).optional().default(''),
  neighborhood: z.string().trim().max(80).optional().default(''),
  business_hours: z.record(z.string().trim().max(60)).default({}),
  session_price: z.string().trim().max(80).optional().default(''),
  whatsapp: z.string().trim().max(40).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  public_email: z.string().trim().email('E-mail público inválido').or(z.literal('')).default(''),
  instagram_url: z.string().trim().url('Instagram inválido').or(z.literal('')).default(''),
  website_url: z.string().trim().url('Site inválido').or(z.literal('')).default(''),
  video_urls: z.array(z.string().trim().url('URL de vídeo inválida')).max(10).default([]),
  segment_fields: z.record(z.union([z.string(), z.boolean()])).default({}),
  minisite_template: minisiteTemplateEnum.default('spotlight_mosaic'),
  minisite_config: minisiteConfigSchema,
  terms_accepted: z.boolean().optional(),
  verification: verificationSchema,
  action: z.enum(['save_draft', 'submit_review']),
});

const LOCKED_PLAN_STATUSES = new Set([
  'approved_awaiting_payment',
  'published',
  'paused',
  'expired',
]);

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: 'Não autenticado.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = listingPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('id')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json({ ok: false, error: 'Perfil não encontrado.' }, { status: 403 });
    }

    type ExistingListingRow = {
      id: string;
      slug: string;
      status: string;
      profile_id: string;
      cover_image_url: string | null;
      gallery_urls: string[];
      plan_id: string | null;
      terms_accepted_at: string | null;
      entitlement_overrides: Partial<PlanEntitlements>;
    };

    const input = parsed.data;
    let existing: ExistingListingRow | null = null;

    if (input.id) {
      const { data } = await admin
        .from('listings')
        .select(
          'id, slug, status, profile_id, cover_image_url, gallery_urls, plan_id, terms_accepted_at, entitlement_overrides'
        )
        .eq('id', input.id)
        .maybeSingle();
      if (!data || data.profile_id !== profile.id) {
        return NextResponse.json({ ok: false, error: 'Anúncio não encontrado.' }, { status: 404 });
      }
      existing = data as ExistingListingRow;
    }

    // Lock plan_id after approval/publication (upgrades go through /painel/assinatura)
    const isPlanLocked = Boolean(existing && LOCKED_PLAN_STATUSES.has(existing.status));
    const selectedPlanId = isPlanLocked
      ? existing!.plan_id
      : input.plan_id ?? existing?.plan_id ?? null;

    const [{ data: planRow }, { data: categoryRow }] = await Promise.all([
      selectedPlanId
        ? admin.from('plans').select('entitlements').eq('id', selectedPlanId).maybeSingle()
        : Promise.resolve({ data: null }),
      admin
        .from('categories')
        .select('field_schema')
        .eq('id', input.category_id)
        .maybeSingle(),
    ]);

    const entitlements = resolveListingEntitlements(
      planRow as Pick<Plan, 'entitlements'> | null,
      existing?.entitlement_overrides
    );

    // Enforce template entitlement
    const chosenTemplate = entitlements.allowed_templates.includes(input.minisite_template)
      ? input.minisite_template
      : entitlements.allowed_templates[0] ?? 'spotlight_mosaic';

    // Validate mandatory category fields + terms when submitting for review
    if (input.action === 'submit_review') {
      if (!input.terms_accepted && !existing?.terms_accepted_at) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Aceite os Termos de Adesão e Política de Privacidade para enviar à curadoria.',
          },
          { status: 400 }
        );
      }

      const fieldDefs = (categoryRow?.field_schema ?? []) as CategoryFieldDef[];
      for (const def of fieldDefs) {
        if (def.required) {
          const val = input.segment_fields[def.key];
          if (val === undefined || val === '' || val === false) {
            return NextResponse.json(
              { ok: false, error: `O campo "${def.label}" é obrigatório nesta categoria.` },
              { status: 400 }
            );
          }
        }
      }
    }

    const trimmedVideos = entitlements.allow_video
      ? input.video_urls.slice(0, entitlements.max_videos)
      : [];

    const waDigits = extractWhatsappDigits(input.whatsapp);

    // Preserve published / approved_awaiting_payment states on content saves
    let nextStatus = existing?.status ?? 'draft';
    if (input.action === 'submit_review') {
      nextStatus =
        existing?.status === 'published' || existing?.status === 'approved_awaiting_payment'
          ? existing.status
          : 'pending_review';
    } else if (
      existing?.status !== 'published' &&
      existing?.status !== 'approved_awaiting_payment'
    ) {
      nextStatus = 'draft';
    }

    const cleanHours: Record<string, string> = {};
    for (const [k, v] of Object.entries(input.business_hours)) {
      if (v.trim()) cleanHours[k] = v.trim();
    }

    const qualityInput = {
      cover_image_url: existing?.cover_image_url ?? null,
      description: input.description,
      practice_areas: input.practice_areas,
      service_mode: input.service_mode,
      city: input.city,
      whatsapp: waDigits,
      phone: input.phone,
      session_price: input.session_price,
      business_hours: cleanHours,
    };
    const { score } = calculateListingQualityScore(qualityInput);

    const termsAcceptedAt =
      existing?.terms_accepted_at ??
      (input.terms_accepted ? new Date().toISOString() : null);

    const record = {
      profile_id: profile.id,
      category_id: input.category_id,
      plan_id: selectedPlanId,
      title: input.title,
      status: nextStatus,
      short_description: input.short_description || input.description.slice(0, 180) || null,
      description: input.description || null,
      profession: input.profession || null,
      practice_areas: input.practice_areas,
      service_mode: input.service_mode,
      country: input.country || 'Brasil',
      state: input.state || null,
      city: input.city || null,
      neighborhood: input.neighborhood || null,
      business_hours: cleanHours,
      session_price: input.session_price || null,
      whatsapp: waDigits,
      phone: input.phone || null,
      public_email: input.public_email || null,
      instagram_url: input.instagram_url || null,
      website_url: input.website_url || null,
      video_urls: trimmedVideos,
      segment_fields: input.segment_fields,
      minisite_template: chosenTemplate,
      minisite_config: input.minisite_config,
      terms_accepted_at: termsAcceptedAt,
      quality_score: score,
    };

    let savedId = existing?.id ?? '';
    let savedSlug = existing?.slug ?? '';

    if (existing) {
      const { error } = await admin.from('listings').update(record).eq('id', existing.id);
      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }
    } else {
      const baseSlug = slugify(input.title) || 'profissional';
      const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
      const { data: created, error } = await admin
        .from('listings')
        .insert({ ...record, slug: uniqueSlug })
        .select('id, slug')
        .single();

      if (error || !created) {
        return NextResponse.json(
          { ok: false, error: error?.message ?? 'Erro ao criar anúncio.' },
          { status: 500 }
        );
      }
      savedId = created.id;
      savedSlug = created.slug;
    }

    if (input.verification && savedId) {
      const docDigits = input.verification.document_number.replace(/\D/g, '');
      await admin.from('listing_verifications').upsert(
        {
          listing_id: savedId,
          document_type: input.verification.document_type ?? null,
          document_number: docDigits || null,
          registry_code: input.verification.registry_code || null,
          reviewer_message: input.verification.reviewer_message || null,
          submitted_at:
            input.action === 'submit_review' ? new Date().toISOString() : null,
        },
        { onConflict: 'listing_id' }
      );
    }

    if (nextStatus === 'pending_review' && existing?.status !== 'pending_review' && user.email) {
      await sendListingSubmittedEmail({ to: user.email, listingTitle: input.title });
    }

    revalidatePath('/painel');
    revalidatePath('/painel/anuncio');
    if (savedSlug) revalidatePath(`/profissional/${savedSlug}`);

    return NextResponse.json({
      ok: true,
      id: savedId,
      slug: savedSlug,
      status: nextStatus,
      quality_score: score,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Requisição inválida.' }, { status: 400 });
  }
}
