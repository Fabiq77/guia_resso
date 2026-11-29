import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

const ALLOWED_MIMES = new Set(['image/webp', 'image/jpeg', 'image/png', 'image/avif']);
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'Arquivo inválido.' }, { status: 400 });
    }
    if (!ALLOWED_MIMES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: 'Envie WebP, JPG, PNG ou AVIF.' },
        { status: 400 }
      );
    }
    if (file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Avatar excede o limite de 2 MB.' },
        { status: 400 }
      );
    }

    const ext =
      file.type === 'image/webp'
        ? 'webp'
        : file.type === 'image/png'
          ? 'png'
          : file.type === 'image/avif'
            ? 'avif'
            : 'jpg';
    const objectPath = `${user.id}/avatar-${Date.now()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const admin = createAdminClient();
    const { error: upErr } = await admin.storage
      .from('avatars')
      .upload(objectPath, buffer, { contentType: file.type, upsert: true });
    if (upErr) return NextResponse.json({ ok: false, error: upErr.message }, { status: 500 });

    const publicUrl = admin.storage.from('avatars').getPublicUrl(objectPath).data.publicUrl;
    await admin
      .from('profiles')
      .update({ avatar_url: publicUrl })
      .eq('auth_user_id', user.id);

    revalidatePath('/painel');
    revalidatePath('/painel/perfil');
    return NextResponse.json({ ok: true, url: publicUrl });
  } catch {
    return NextResponse.json({ ok: false, error: 'Falha ao enviar avatar.' }, { status: 500 });
  }
}
