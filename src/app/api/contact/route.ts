import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveListingOwnerEmail } from '@/lib/auth/admin';
import { sendNewLeadNotificationEmail } from '@/lib/email/resend';
import { verifyTurnstileToken } from '@/lib/security/turnstile';
import { createAdminClient } from '@/lib/supabase/admin';

const contactSchema = z.object({
  form_type: z.enum(['contact', 'listing_inquiry', 'advertiser_lead']),
  listing_id: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(2, 'Informe seu nome completo').max(120),
  email: z.string().trim().email('E-mail inválido').max(160),
  phone: z.string().trim().max(40).optional().default(''),
  message: z.string().trim().min(5, 'Escreva uma mensagem breve').max(2000),
  turnstile_token: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = contactSchema.safeParse(raw);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? 'Dados inválidos.';
      return NextResponse.json({ ok: false, error: msg }, { status: 400 });
    }

    const turnstileOk = await verifyTurnstileToken(parsed.data.turnstile_token);
    if (!turnstileOk) {
      return NextResponse.json(
        { ok: false, error: 'Falha na verificação anti-spam.' },
        { status: 403 }
      );
    }

    const admin = createAdminClient();
    const { error } = await admin.from('contact_submissions').insert({
      form_type: parsed.data.form_type,
      listing_id: parsed.data.listing_id ?? null,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      message: parsed.data.message,
      status: 'new',
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: 'Erro ao salvar mensagem.' },
        { status: 500 }
      );
    }

    let notifyTo = process.env.ADMIN_NOTIFICATION_EMAIL || '';
    let contextLabel =
      parsed.data.form_type === 'advertiser_lead' ? 'Interesse de Anunciante' : 'Contato Geral';

    if (parsed.data.listing_id) {
      const { data: lst } = await admin
        .from('listings')
        .select('title, slug, public_email, profile_id')
        .eq('id', parsed.data.listing_id)
        .maybeSingle();

      if (lst) {
        contextLabel = `Anúncio: ${lst.title}`;
        const ownerEmail = await resolveListingOwnerEmail(
          admin,
          lst.profile_id,
          lst.public_email
        );
        if (ownerEmail) notifyTo = ownerEmail;

        await admin.from('analytics_events').insert({
          listing_id: parsed.data.listing_id,
          event_type: 'lead_submit',
          referrer_path: `/profissional/${lst.slug}`,
        });
      }
    }

    if (notifyTo) {
      await sendNewLeadNotificationEmail({
        to: notifyTo,
        leadName: parsed.data.name,
        leadEmail: parsed.data.email,
        leadPhone: parsed.data.phone || null,
        message: parsed.data.message,
        contextLabel,
      });
    }

    return NextResponse.json({
      ok: true,
      message: 'Sua mensagem foi registrada e enviada com sucesso.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Requisição inválida.' }, { status: 400 });
  }
}
