import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendReviewVerificationEmail } from '@/lib/email/resend';
import { verifyTurnstileToken } from '@/lib/security/turnstile';
import { createAdminClient } from '@/lib/supabase/admin';

const reviewSchema = z.object({
  listing_id: z.string().uuid(),
  reviewer_name: z.string().trim().min(2, 'Informe seu nome').max(100),
  reviewer_email: z.string().trim().email('E-mail inválido').max(160),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10, 'Escreva pelo menos 10 caracteres').max(1500),
  turnstile_token: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = reviewSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const turnstileOk = await verifyTurnstileToken(parsed.data.turnstile_token);
    if (!turnstileOk) {
      return NextResponse.json(
        { ok: false, error: 'Falha na verificação anti-spam.' },
        { status: 403 }
      );
    }

    const admin = createAdminClient();
    const { data: listing } = await admin
      .from('listings')
      .select('id, title, status')
      .eq('id', parsed.data.listing_id)
      .eq('status', 'published')
      .maybeSingle();

    if (!listing) {
      return NextResponse.json(
        { ok: false, error: 'Anúncio não encontrado ou indisponível.' },
        { status: 404 }
      );
    }

    const token = crypto.randomBytes(24).toString('hex');
    const { error } = await admin.from('reviews').insert({
      listing_id: listing.id,
      reviewer_name: parsed.data.reviewer_name,
      reviewer_email: parsed.data.reviewer_email.toLowerCase(),
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      email_verified: false,
      verification_token: token,
      status: 'pending_verification',
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: 'Não foi possível registrar a avaliação.' },
        { status: 500 }
      );
    }

    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
    const confirmUrl = `${siteUrl}/avaliacoes/confirmar?token=${token}`;
    const mailResult = await sendReviewVerificationEmail({
      to: parsed.data.reviewer_email,
      reviewerName: parsed.data.reviewer_name,
      listingTitle: listing.title,
      confirmUrl,
    });

    return NextResponse.json({
      ok: true,
      email_sent: mailResult.sent,
      message: mailResult.sent
        ? 'Avaliação registrada! Enviamos um link de confirmação para o seu e-mail.'
        : 'Avaliação registrada e aguardando verificação de e-mail (configure RESEND_API_KEY para envio automático).',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Requisição inválida.' }, { status: 400 });
  }
}
