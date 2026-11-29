import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const patchSchema = z.object({
  status: z.enum(['new', 'replied', 'archived']),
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

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Status inválido.' }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('auth_user_id', user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ ok: false }, { status: 403 });

  const { data: msg } = await admin
    .from('contact_submissions')
    .select('id, listing:listings(profile_id)')
    .eq('id', id)
    .eq('form_type', 'listing_inquiry')
    .maybeSingle();

  const lst = msg ? (Array.isArray(msg.listing) ? msg.listing[0] : msg.listing) : null;
  if (!msg || !lst || lst.profile_id !== profile.id) {
    return NextResponse.json({ ok: false, error: 'Mensagem não encontrada.' }, { status: 404 });
  }

  const { error } = await admin
    .from('contact_submissions')
    .update({
      status: parsed.data.status,
      replied_at: parsed.data.status === 'replied' ? new Date().toISOString() : null,
    })
    .eq('id', id);

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  revalidatePath('/painel');
  revalidatePath('/painel/mensagens');
  return NextResponse.json({ ok: true });
}
