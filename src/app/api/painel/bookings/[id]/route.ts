import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendBookingStatusUpdateClientEmail } from '@/lib/email/resend';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const patchBookingSchema = z.object({
  status: z.enum(['confirmed', 'cancelled_by_owner', 'completed', 'no_show']),
  owner_notes: z.string().trim().max(1000).optional().nullable(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ ok: false, error: 'ID inválido.' }, { status: 400 });
  }

  const parsed = patchBookingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Dados inválidos.' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('auth_user_id', user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ ok: false }, { status: 403 });

  const { data: booking } = await admin
    .from('bookings')
    .select('*, listing:listings(id, title, slug, profile_id)')
    .eq('id', id)
    .maybeSingle();

  const lst = booking
    ? Array.isArray(booking.listing)
      ? booking.listing[0]
      : booking.listing
    : null;

  if (!booking || !lst || lst.profile_id !== profile.id) {
    return NextResponse.json({ ok: false, error: 'Agendamento não encontrado.' }, { status: 404 });
  }

  const { data: updated, error } = await admin
    .from('bookings')
    .update({
      status: parsed.data.status,
      owner_notes: parsed.data.owner_notes ?? booking.owner_notes,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !updated) {
    return NextResponse.json({ ok: false, error: error?.message ?? 'Erro.' }, { status: 500 });
  }

  if (parsed.data.status === 'confirmed' || parsed.data.status === 'cancelled_by_owner') {
    await sendBookingStatusUpdateClientEmail({
      to: booking.client_email,
      clientName: booking.client_name,
      listingTitle: lst.title,
      serviceName: booking.service_name,
      startsAtIso: booking.starts_at,
      status: parsed.data.status === 'confirmed' ? 'confirmed' : 'cancelled',
      ownerNotes: parsed.data.owner_notes,
    });
  }

  revalidatePath('/painel');
  revalidatePath('/painel/agendamento');
  return NextResponse.json({ ok: true, booking: updated });
}
