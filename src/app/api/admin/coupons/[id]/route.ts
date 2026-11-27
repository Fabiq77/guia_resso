import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminApi } from '@/lib/auth/admin';

const couponSchema = z.object({
  listing_id: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(3).max(120),
  code: z.string().trim().max(40).optional().nullable(),
  description: z.string().trim().max(300).optional().nullable(),
  discount_label: z.string().trim().max(60).optional().nullable(),
  external_url: z.string().trim().url('URL inválida').or(z.literal('')).optional().nullable(),
  expires_at: z.string().trim().optional().nullable(),
  active: z.boolean().default(true),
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

  const parsed = couponSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const expiresAtIso = input.expires_at ? new Date(input.expires_at).toISOString() : null;

  const { admin } = auth;
  const { data, error } = await admin
    .from('coupons')
    .update({
      listing_id: input.listing_id || null,
      title: input.title,
      code: input.code || null,
      description: input.description || null,
      discount_label: input.discount_label || null,
      external_url: input.external_url || null,
      expires_at: expiresAtIso,
      active: input.active,
    })
    .eq('id', id)
    .select('*, listing:listings(slug)')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? 'Cupom não encontrado.' },
      { status: 400 }
    );
  }

  const lst = Array.isArray(data.listing) ? data.listing[0] : data.listing;
  revalidatePath('/cupons');
  if (lst?.slug) revalidatePath(`/profissional/${lst.slug}`);
  revalidatePath('/admin/cupons');

  return NextResponse.json({ ok: true, coupon: data });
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
  const { error } = await admin.from('coupons').delete().eq('id', id);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  revalidatePath('/cupons');
  revalidatePath('/admin/cupons');
  return NextResponse.json({ ok: true });
}
