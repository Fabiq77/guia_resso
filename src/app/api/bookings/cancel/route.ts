import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveListingOwnerEmail } from '@/lib/auth/admin';
import { sendBookingStatusUpdateClientEmail } from '@/lib/email/resend';
import { createAdminClient } from '@/lib/supabase/admin';

const cancelSchema = z.object({
  token: z.string().trim().min(10).max(120),
});

export async function POST(request: Request) {
  const parsed = cancelSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Token inválido.' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: booking } = await admin
    .from('bookings')
    .select('id, status, service_name, starts_at, client_name, client_email, listing:listings(title, profile_id, public_email)')
    .eq('cancellation_token', parsed.data.token)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json({ ok: false, error: 'Agendamento não encontrado.' }, { status: 404 });
  }

  if (booking.status !== 'pending' && booking.status !== 'confirmed') {
    return NextResponse.json(
      { ok: false, error: 'Este agendamento já foi cancelado ou concluído.' },
      { status: 409 }
    );
  }

  const { error } = await admin
    .from('bookings')
    .update({ status: 'cancelled_by_client' })
    .eq('id', booking.id);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const lst = Array.isArray(booking.listing) ? booking.listing[0] : booking.listing;
  if (lst) {
    const ownerEmail = await resolveListingOwnerEmail(
      admin,
      lst.profile_id,
      lst.public_email
    );
    await Promise.all([
      sendBookingStatusUpdateClientEmail({
        to: booking.client_email,
        clientName: booking.client_name,
        listingTitle: lst.title,
        serviceName: booking.service_name,
        startsAtIso: booking.starts_at,
        status: 'cancelled',
      }),
      ownerEmail
        ? sendBookingStatusUpdateClientEmail({
            to: ownerEmail,
            clientName: `${booking.client_name} (cancelado pelo cliente)`,
            listingTitle: lst.title,
            serviceName: booking.service_name,
            startsAtIso: booking.starts_at,
            status: 'cancelled',
          })
        : Promise.resolve(),
    ]);
  }

  return NextResponse.json({ ok: true });
}
