import { NextResponse } from 'next/server';
import { buildIcsContent } from '@/lib/bookings/slots';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = (searchParams.get('token') ?? '').trim();
  if (!token || token.length < 10) {
    return NextResponse.json({ ok: false, error: 'Token inválido.' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: booking } = await admin
    .from('bookings')
    .select('id, service_name, service_mode, starts_at, ends_at, listing:listings(title)')
    .eq('cancellation_token', token)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json({ ok: false, error: 'Não encontrado.' }, { status: 404 });
  }

  const lst = Array.isArray(booking.listing) ? booking.listing[0] : booking.listing;
  const ics = buildIcsContent({
    uid: booking.id,
    title: `${booking.service_name} — ${lst?.title ?? 'Guia Ressonantes'}`,
    description: `Atendimento ${booking.service_mode} agendado pelo Guia Comercial Ressonantes Quânticos.`,
    startsAtIso: booking.starts_at,
    endsAtIso: booking.ends_at,
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="agendamento-ressonantes.ics"',
    },
  });
}
