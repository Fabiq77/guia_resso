import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isSupabaseConfigured } from '@/lib/data/repository';
import { createAdminClient } from '@/lib/supabase/admin';

const contactSchema = z.object({
  form_type: z.enum(['contact', 'listing_inquiry', 'advertiser_lead']),
  listing_id: z.string().nullable().optional(),
  name: z.string().trim().min(2, 'Informe seu nome completo').max(120),
  email: z.string().trim().email('E-mail inválido').max(160),
  phone: z.string().trim().max(40).optional().default(''),
  message: z.string().trim().min(5, 'Escreva uma mensagem breve').max(2000),
  turnstile_token: z.string().optional(),
});

async function verifyTurnstile(token: string | undefined): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || secret.includes('xxxx')) return true;
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }),
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = contactSchema.safeParse(raw);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? 'Dados inválidos.';
      return NextResponse.json({ ok: false, error: msg }, { status: 400 });
    }

    const turnstileOk = await verifyTurnstile(parsed.data.turnstile_token);
    if (!turnstileOk) {
      return NextResponse.json(
        { ok: false, error: 'Falha na verificação anti-spam.' },
        { status: 403 }
      );
    }

    if (isSupabaseConfigured()) {
      const admin = createAdminClient();
      const uuidListing = z.string().uuid().safeParse(parsed.data.listing_id);
      const { error } = await admin.from('contact_submissions').insert({
        form_type: parsed.data.form_type,
        listing_id: uuidListing.success ? uuidListing.data : null,
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone || null,
        message: parsed.data.message,
      });

      if (error) {
        return NextResponse.json(
          { ok: false, error: 'Erro ao salvar mensagem.' },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        message: 'Sua mensagem foi registrada e enviada com sucesso.',
      });
    }

    return NextResponse.json({
      ok: true,
      preview: true,
      message:
        'Modo preview ativo (sem .env.local do Supabase ainda): validação aprovada e mensagem simulada com sucesso.',
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Requisição inválida.' }, { status: 400 });
  }
}
