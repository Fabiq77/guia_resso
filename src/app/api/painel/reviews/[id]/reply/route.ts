import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Plan, PlanEntitlements } from '@/types/database';

const replySchema = z.object({
  reply: z.string().trim().min(3, 'Escreva uma resposta válida').max(800),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: reviewId } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: 'Não autenticado.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = replySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? 'Dados inválidos.' },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('id')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json({ ok: false, error: 'Perfil não encontrado.' }, { status: 403 });
    }

    const { data: review } = await admin
      .from('reviews')
      .select('id, status, listing_id, listing:listings(id, slug, profile_id, entitlement_overrides, plan:plans(entitlements))')
      .eq('id', reviewId)
      .maybeSingle();

    if (!review) {
      return NextResponse.json({ ok: false, error: 'Avaliação não encontrada.' }, { status: 404 });
    }

    const lst = Array.isArray(review.listing) ? review.listing[0] : review.listing;
    if (!lst || lst.profile_id !== profile.id) {
      return NextResponse.json({ ok: false, error: 'Acesso negado.' }, { status: 403 });
    }

    if (review.status !== 'approved') {
      return NextResponse.json(
        { ok: false, error: 'Apenas avaliações aprovadas podem ser respondidas.' },
        { status: 409 }
      );
    }

    const planObj = Array.isArray(lst.plan) ? lst.plan[0] : lst.plan;
    const ent = resolveListingEntitlements(
      planObj as Pick<Plan, 'entitlements'> | null,
      lst.entitlement_overrides as Partial<PlanEntitlements> | null
    );
    if (!ent.allow_reviews) {
      return NextResponse.json(
        { ok: false, error: 'Seu plano atual não inclui resposta a avaliações.' },
        { status: 403 }
      );
    }

    const { error } = await admin
      .from('reviews')
      .update({
        owner_reply: parsed.data.reply,
        owner_replied_at: new Date().toISOString(),
      })
      .eq('id', reviewId);

    if (error) {
      return NextResponse.json({ ok: false, error: 'Erro ao salvar resposta.' }, { status: 500 });
    }

    revalidatePath(`/profissional/${lst.slug}`);
    revalidatePath('/painel/avaliacoes');
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Requisição inválida.' }, { status: 400 });
  }
}
