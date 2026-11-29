import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Nome obrigatório').max(120),
  bio: z.string().trim().max(1200).optional().nullable(),
  whatsapp: z.string().trim().max(40).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  instagram_url: z.string().trim().url('Instagram inválido').or(z.literal('')).optional().nullable(),
  website_url: z.string().trim().url('Site inválido').or(z.literal('')).optional().nullable(),
  session_price: z.string().trim().max(80).optional().nullable(),
});

export async function PUT(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const input = parsed.data;
  const { error } = await admin
    .from('profiles')
    .update({
      full_name: input.full_name,
      bio: input.bio || null,
      whatsapp: input.whatsapp || null,
      phone: input.phone || null,
      instagram_url: input.instagram_url || null,
      website_url: input.website_url || null,
      session_price: input.session_price || null,
    })
    .eq('auth_user_id', user.id);

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  revalidatePath('/painel');
  revalidatePath('/painel/perfil');
  return NextResponse.json({ ok: true });
}
