import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/admin';

const reviewModerationSchema = z.object({
  status: z.enum(['approved', 'rejected', 'pending_moderation']),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ ok: false, error: 'ID inválido.' }, { status: 400 });
  }

  const parsed = reviewModerationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Status inválido.' }, { status: 400 });
  }

  const { admin } = auth;
  const { data: review, error } = await admin
    .from('reviews')
    .update({ status: parsed.data.status })
    .eq('id', id)
    .select('id, listing:listings(slug)')
    .single();

  if (error || !review) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? 'Avaliação não encontrada.' },
      { status: 404 }
    );
  }

  const lst = Array.isArray(review.listing) ? review.listing[0] : review.listing;
  if (lst?.slug) revalidatePath(`/profissional/${lst.slug}`);
  revalidatePath('/ache-aqui');
  revalidatePath('/admin');
  revalidatePath('/admin/avaliacoes');

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ ok: false, error: 'ID inválido.' }, { status: 400 });
  }

  const { admin } = auth;
  const { data: existing } = await admin
    .from('reviews')
    .select('listing:listings(slug)')
    .eq('id', id)
    .maybeSingle();

  const { error } = await admin.from('reviews').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  const lst = existing
    ? Array.isArray(existing.listing)
      ? existing.listing[0]
      : existing.listing
    : null;
  if (lst?.slug) revalidatePath(`/profissional/${lst.slug}`);
  revalidatePath('/admin');
  revalidatePath('/admin/avaliacoes');

  return NextResponse.json({ ok: true });
}
