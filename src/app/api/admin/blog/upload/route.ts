import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/auth/admin';

const ALLOWED_MIMES = new Set(['image/webp', 'image/jpeg', 'image/png', 'image/avif']);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'Arquivo inválido.' }, { status: 400 });
    }
    if (!ALLOWED_MIMES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: 'Formato não permitido. Envie WebP, JPG, PNG ou AVIF.' },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Arquivo excede o limite de 5 MB.' },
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
    const objectPath = `covers/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { admin } = auth;
    const { error: upErr } = await admin.storage
      .from('blog-media')
      .upload(objectPath, buffer, { contentType: file.type, upsert: false });

    if (upErr) {
      return NextResponse.json({ ok: false, error: upErr.message }, { status: 500 });
    }

    const publicUrl = admin.storage.from('blog-media').getPublicUrl(objectPath).data.publicUrl;
    return NextResponse.json({ ok: true, url: publicUrl });
  } catch {
    return NextResponse.json({ ok: false, error: 'Falha ao enviar imagem.' }, { status: 500 });
  }
}
