import { NextResponse } from 'next/server';
import { resolveListingEntitlements } from '@/lib/entitlements';
import { getAdvertiserMetrics } from '@/lib/painel/metrics';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Plan, PlanEntitlements } from '@/types/database';

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('auth_user_id', user.id)
    .maybeSingle();
  if (!profile) return NextResponse.json({ ok: false }, { status: 403 });

  const { data: listing } = await admin
    .from('listings')
    .select('id, slug, entitlement_overrides, plan:plans(entitlements)')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!listing) return NextResponse.json({ ok: false }, { status: 404 });

  const planObj = Array.isArray(listing.plan) ? listing.plan[0] : listing.plan;
  const ent = resolveListingEntitlements(
    planObj as Pick<Plan, 'entitlements'> | null,
    listing.entitlement_overrides as Partial<PlanEntitlements> | null
  );
  if (ent.analytics_level !== 'full') {
    return NextResponse.json(
      { ok: false, error: 'Exportação CSV disponível nos planos Profissional e Destaque.' },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawDays = searchParams.get('janela');
  const days: 7 | 30 | 90 = rawDays === '7' ? 7 : rawDays === '90' ? 90 : 30;
  const metrics = await getAdvertiserMetrics(listing.id, days);

  const lines = [
    'data,visualizacoes,acoes_conversao',
    ...metrics.dailySeries.map((d) => `${d.date},${d.views},${d.conversions}`),
  ];

  return new NextResponse(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="metricas-${listing.slug}-${days}d.csv"`,
    },
  });
}
