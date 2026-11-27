import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi, resolveListingOwnerEmail } from '@/lib/auth/admin';
import {
  sendListingApprovedForPaymentEmail,
  sendListingChangesRequestedEmail,
  sendListingCourtesyPublishedEmail,
  sendListingRejectedEmail,
} from '@/lib/email/resend';
import type { PlanEntitlements } from '@/types/database';

const overridesSchema = z
  .object({
    max_photos: z.number().int().min(1).max(50).optional(),
    allow_video: z.boolean().optional(),
    max_videos: z.number().int().min(0).max(20).optional(),
    allow_coupons: z.boolean().optional(),
    max_coupons: z.number().int().min(0).max(20).optional(),
    allow_reviews: z.boolean().optional(),
    verified_badge: z.enum(['standard', 'verified', 'premium']).optional(),
    search_boost: z.number().int().min(0).max(200).optional(),
    allow_ads: z.boolean().optional(),
    analytics_level: z.enum(['basic', 'full']).optional(),
  })
  .partial();

const patchSchema = z.object({
  action: z.enum([
    'approve_payment',
    'publish_courtesy',
    'request_changes',
    'reject',
    'pause',
    'reactivate',
    'update_config',
  ]),
  review_notes: z.string().trim().max(2000).optional().nullable(),
  plan_id: z.string().uuid().optional().nullable(),
  featured: z.boolean().optional(),
  is_courtesy: z.boolean().optional(),
  courtesy_until: z.string().trim().optional().nullable(),
  entitlement_overrides: overridesSchema.optional(),
});

function toIsoOrNull(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ ok: false, error: 'ID inválido.' }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const { admin } = auth;
  const { data: existing } = await admin
    .from('listings')
    .select(
      'id, title, slug, status, profile_id, plan_id, public_email, featured, is_courtesy, courtesy_until, published_at, category:categories(slug)'
    )
    .eq('id', id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ ok: false, error: 'Anúncio não encontrado.' }, { status: 404 });
  }

  const input = parsed.data;
  const nowIso = new Date().toISOString();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ressonantes.site').replace(/\/$/, '');
  const updatePayload: Record<string, unknown> = {};

  if (input.action === 'request_changes' && !input.review_notes?.trim()) {
    return NextResponse.json(
      { ok: false, error: 'Informe as observações para solicitar ajustes ao anunciante.' },
      { status: 400 }
    );
  }

  if (input.plan_id !== undefined) updatePayload.plan_id = input.plan_id;
  if (input.featured !== undefined) updatePayload.featured = input.featured;
  if (input.review_notes !== undefined) updatePayload.review_notes = input.review_notes || null;

  switch (input.action) {
    case 'approve_payment': {
      updatePayload.status = 'approved_awaiting_payment';
      updatePayload.is_courtesy = false;
      break;
    }
    case 'publish_courtesy': {
      const courtesyIso = toIsoOrNull(input.courtesy_until);
      updatePayload.status = 'published';
      updatePayload.is_courtesy = true;
      updatePayload.courtesy_until = courtesyIso;
      updatePayload.expires_at = courtesyIso;
      updatePayload.published_at = existing.published_at ?? nowIso;
      break;
    }
    case 'request_changes': {
      updatePayload.status = 'changes_requested';
      break;
    }
    case 'reject': {
      updatePayload.status = 'rejected';
      break;
    }
    case 'pause': {
      updatePayload.status = 'paused';
      break;
    }
    case 'reactivate': {
      updatePayload.status = 'published';
      updatePayload.published_at = existing.published_at ?? nowIso;
      break;
    }
    case 'update_config': {
      if (input.is_courtesy !== undefined) {
        updatePayload.is_courtesy = input.is_courtesy;
      }
      if (input.courtesy_until !== undefined) {
        const courtesyIso = toIsoOrNull(input.courtesy_until);
        updatePayload.courtesy_until = courtesyIso;
        if (input.is_courtesy ?? existing.is_courtesy) {
          updatePayload.expires_at = courtesyIso;
        }
      }
      if (input.entitlement_overrides !== undefined) {
        const cleanOverrides: Partial<PlanEntitlements> = {};
        for (const [k, v] of Object.entries(input.entitlement_overrides)) {
          if (v !== undefined) {
            (cleanOverrides as Record<string, unknown>)[k] = v;
          }
        }
        updatePayload.entitlement_overrides = cleanOverrides;
      }
      break;
    }
  }

  const { data: updated, error } = await admin
    .from('listings')
    .update(updatePayload)
    .eq('id', id)
    .select('*')
    .single();

  if (error || !updated) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? 'Falha ao atualizar anúncio.' },
      { status: 500 }
    );
  }

  // Record courtesy subscription entry when publishing as courtesy if plan is linked
  if (input.action === 'publish_courtesy' && updated.plan_id) {
    const { data: existingCourtesySub } = await admin
      .from('subscriptions')
      .select('id')
      .eq('listing_id', id)
      .eq('billing_mode', 'courtesy')
      .maybeSingle();

    if (existingCourtesySub) {
      await admin
        .from('subscriptions')
        .update({
          plan_id: updated.plan_id,
          status: 'authorized',
          current_period_start: nowIso,
          current_period_end: updated.courtesy_until,
        })
        .eq('id', existingCourtesySub.id);
    } else {
      await admin.from('subscriptions').insert({
        listing_id: id,
        profile_id: existing.profile_id,
        plan_id: updated.plan_id,
        billing_mode: 'courtesy',
        status: 'authorized',
        amount_cents: 0,
        current_period_start: nowIso,
        current_period_end: updated.courtesy_until,
      });
    }
  }

  // Send transactional notification emails when moderation status changes
  if (
    input.action === 'approve_payment' ||
    input.action === 'publish_courtesy' ||
    input.action === 'request_changes' ||
    input.action === 'reject'
  ) {
    const ownerEmail = await resolveListingOwnerEmail(
      admin,
      existing.profile_id,
      existing.public_email
    );
    if (ownerEmail) {
      if (input.action === 'approve_payment') {
        await sendListingApprovedForPaymentEmail({
          to: ownerEmail,
          listingTitle: existing.title,
          checkoutPageUrl: `${siteUrl}/painel/assinatura`,
        });
      } else if (input.action === 'publish_courtesy') {
        await sendListingCourtesyPublishedEmail({
          to: ownerEmail,
          listingTitle: existing.title,
          publicUrl: `${siteUrl}/profissional/${existing.slug}`,
          courtesyUntilIso: updated.courtesy_until,
        });
      } else if (input.action === 'request_changes' && input.review_notes) {
        await sendListingChangesRequestedEmail({
          to: ownerEmail,
          listingTitle: existing.title,
          reviewNotes: input.review_notes,
          editUrl: `${siteUrl}/painel/anuncio`,
        });
      } else if (input.action === 'reject') {
        await sendListingRejectedEmail({
          to: ownerEmail,
          listingTitle: existing.title,
          reviewNotes: input.review_notes,
        });
      }
    }
  }

  const catObj = Array.isArray(existing.category) ? existing.category[0] : existing.category;
  revalidatePath('/');
  revalidatePath('/ache-aqui');
  revalidatePath(`/profissional/${existing.slug}`);
  if (catObj?.slug) revalidatePath(`/categoria/${catObj.slug}`);
  revalidatePath('/painel');
  revalidatePath('/painel/assinatura');
  revalidatePath('/admin');
  revalidatePath('/admin/anuncios');

  return NextResponse.json({ ok: true, listing: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ ok: false, error: 'ID inválido.' }, { status: 400 });
  }

  const { admin } = auth;
  const { data: existing } = await admin
    .from('listings')
    .select('slug, category:categories(slug)')
    .eq('id', id)
    .maybeSingle();

  const { error } = await admin.from('listings').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const catObj = existing
    ? Array.isArray(existing.category)
      ? existing.category[0]
      : existing.category
    : null;
  revalidatePath('/');
  revalidatePath('/ache-aqui');
  if (existing?.slug) revalidatePath(`/profissional/${existing.slug}`);
  if (catObj?.slug) revalidatePath(`/categoria/${catObj.slug}`);
  revalidatePath('/admin');
  revalidatePath('/admin/anuncios');

  return NextResponse.json({ ok: true });
}
