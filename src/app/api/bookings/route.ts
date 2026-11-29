import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveListingOwnerEmail } from '@/lib/auth/admin';
import {
  buildGoogleCalendarUrl,
  computeAvailableSlotsForDate,
} from '@/lib/bookings/slots';
import {
  sendBookingCreatedClientEmail,
  sendNewBookingOwnerEmail,
} from '@/lib/email/resend';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { verifyTurnstileToken } from '@/lib/security/turnstile';
import { createAdminClient } from '@/lib/supabase/admin';
import type { BookingSettings, Plan, PlanEntitlements } from '@/types/database';

const createBookingSchema = z.object({
  listing_id: z.string().uuid(),
  service_name: z.string().trim().min(2).max(120),
  service_mode: z.string().trim().min(2).max(40).default('online'),
  starts_at: z.string().datetime({ offset: true }).or(z.string().datetime()),
  client_name: z.string().trim().min(2, 'Informe seu nome completo').max(120),
  client_email: z.string().trim().email('E-mail inválido').max(160),
  client_phone: z.string().trim().min(8, 'Informe um WhatsApp válido').max(40),
  notes: z.string().trim().max(1000).optional().default(''),
  turnstile_token: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const parsed = createBookingSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const turnstileOk = await verifyTurnstileToken(input.turnstile_token);
    if (!turnstileOk) {
      return NextResponse.json(
        { ok: false, error: 'Falha na verificação anti-spam.' },
        { status: 403 }
      );
    }

    const admin = createAdminClient();
    const [{ data: listing }, { data: settings }] = await Promise.all([
      admin
        .from('listings')
        .select('id, title, slug, status, profile_id, public_email, entitlement_overrides, plan:plans(entitlements)')
        .eq('id', input.listing_id)
        .maybeSingle(),
      admin
        .from('booking_settings')
        .select('*')
        .eq('listing_id', input.listing_id)
        .maybeSingle(),
    ]);

    if (!listing || listing.status !== 'published') {
      return NextResponse.json(
        { ok: false, error: 'Anúncio indisponível para agendamento.' },
        { status: 404 }
      );
    }

    const planObj = Array.isArray(listing.plan) ? listing.plan[0] : listing.plan;
    const ent = resolveListingEntitlements(
      planObj as Pick<Plan, 'entitlements'> | null,
      listing.entitlement_overrides as Partial<PlanEntitlements> | null
    );

    if (!ent.allow_booking || !settings || !settings.enabled || settings.mode !== 'native') {
      return NextResponse.json(
        { ok: false, error: 'Agendamento nativo não habilitado para este perfil.' },
        { status: 403 }
      );
    }

    const typedSettings = settings as BookingSettings;
    const tz = typedSettings.timezone || 'America/Sao_Paulo';
    const startDate = new Date(input.starts_at);
    if (Number.isNaN(startDate.getTime())) {
      return NextResponse.json({ ok: false, error: 'Horário inválido.' }, { status: 400 });
    }

    const dateYmd = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(startDate);

    const dayStart = new Date(startDate.getTime() - 24 * 3600_000);
    const dayEnd = new Date(startDate.getTime() + 24 * 3600_000);

    const { data: busy } = await admin
      .from('bookings')
      .select('starts_at, ends_at')
      .eq('listing_id', listing.id)
      .in('status', ['pending', 'confirmed'])
      .gte('starts_at', dayStart.toISOString())
      .lte('starts_at', dayEnd.toISOString());

    const available = computeAvailableSlotsForDate({
      dateYmd,
      settings: typedSettings,
      existingBookings: busy ?? [],
    });

    const matchedSlot = available.find(
      (s) => new Date(s.startsAtIso).getTime() === startDate.getTime()
    );
    if (!matchedSlot) {
      return NextResponse.json(
        { ok: false, error: 'Este horário não está mais disponível. Escolha outro.' },
        { status: 409 }
      );
    }

    const initialStatus = typedSettings.confirmation_mode === 'auto' ? 'confirmed' : 'pending';
    const cancellationToken = crypto.randomBytes(24).toString('hex');

    const { data: created, error: insertErr } = await admin
      .from('bookings')
      .insert({
        listing_id: listing.id,
        service_name: input.service_name,
        service_mode: input.service_mode,
        starts_at: matchedSlot.startsAtIso,
        ends_at: matchedSlot.endsAtIso,
        client_name: input.client_name,
        client_email: input.client_email,
        client_phone: input.client_phone,
        notes: input.notes || null,
        status: initialStatus,
        cancellation_token: cancellationToken,
      })
      .select('*')
      .single();

    if (insertErr) {
      if (insertErr.code === '23505') {
        return NextResponse.json(
          { ok: false, error: 'Este horário acabou de ser reservado. Escolha outro.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ ok: false, error: insertErr.message }, { status: 500 });
    }

    await admin.from('analytics_events').insert({
      listing_id: listing.id,
      event_type: 'booking_created',
      referrer_path: `/profissional/${listing.slug}`,
    });

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin
    ).replace(/\/$/, '');
    const cancelUrl = `${siteUrl}/agendamento/cancelar?token=${cancellationToken}`;
    const icsUrl = `${siteUrl}/api/bookings/ics?token=${cancellationToken}`;
    const googleCalendarUrl = buildGoogleCalendarUrl({
      title: `${input.service_name} — ${listing.title}`,
      details: typedSettings.instructions || `Atendimento via Guia Ressonantes Quânticos (${input.service_mode}).`,
      startsAtIso: matchedSlot.startsAtIso,
      endsAtIso: matchedSlot.endsAtIso,
    });

    const ownerEmail = await resolveListingOwnerEmail(
      admin,
      listing.profile_id,
      listing.public_email
    );

    await Promise.all([
      ownerEmail
        ? sendNewBookingOwnerEmail({
            to: ownerEmail,
            listingTitle: listing.title,
            clientName: input.client_name,
            clientEmail: input.client_email,
            clientPhone: input.client_phone,
            serviceName: input.service_name,
            serviceMode: input.service_mode,
            startsAtIso: matchedSlot.startsAtIso,
            status: initialStatus,
            panelUrl: `${siteUrl}/painel/agendamento`,
          })
        : Promise.resolve(),
      sendBookingCreatedClientEmail({
        to: input.client_email,
        clientName: input.client_name,
        listingTitle: listing.title,
        serviceName: input.service_name,
        startsAtIso: matchedSlot.startsAtIso,
        status: initialStatus,
        instructions: typedSettings.instructions,
        googleCalendarUrl,
        icsUrl,
        cancelUrl,
      }),
    ]);

    return NextResponse.json(
      {
        ok: true,
        booking: {
          id: created.id,
          status: created.status,
          starts_at: created.starts_at,
          cancellation_token: created.cancellation_token,
          google_calendar_url: googleCalendarUrl,
          ics_url: icsUrl,
          cancel_url: cancelUrl,
          instructions: typedSettings.instructions,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Erro ao registrar agendamento.' }, { status: 400 });
  }
}
