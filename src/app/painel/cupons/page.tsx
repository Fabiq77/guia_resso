import Link from 'next/link';
import { Lock, Tag } from 'lucide-react';
import { PainelCouponsManager, type PainelCouponRow } from '@/components/painel/coupons-manager';
import { Card, CardContent } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function PainelCuponsPage() {
  const { profile } = await getAuthenticatedProfile();
  const { listing, activePlan, entitlements } = await getAdvertiserWorkspace(profile.id);

  if (!listing) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-ink-muted">
          Crie seu anúncio primeiro para publicar cupons.
        </CardContent>
      </Card>
    );
  }

  if (!entitlements.allow_coupons) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink-strong">Cupons</h1>
          <p className="text-sm text-ink-muted">
            Atraia mais contatos oferecendo condições especiais no seu mini-site e na vitrine de cupons.
          </p>
        </div>
        <Card className="border-brand-accent/40">
          <CardContent className="space-y-4 pt-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-accent/15 px-3 py-1 text-xs font-semibold text-[#8A5B17]">
              <Lock className="h-3.5 w-3.5" />
              Disponível nos planos Profissional e Destaque
            </div>
            <h2 className="font-serif text-xl font-semibold text-ink-strong">
              O plano {activePlan?.name ?? 'Essencial'} não inclui publicação de cupons
            </h2>
            <Link
              href="/painel/assinatura"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white"
            >
              <Tag className="h-4 w-4" />
              Fazer upgrade de plano
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from('coupons')
    .select('id, title, code, discount_label, description, external_url, expires_at, active')
    .eq('listing_id', listing.id)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">Cupons</h1>
        <p className="text-sm text-ink-muted">
          Crie e gerencie cupons exibidos no seu mini-site e em{' '}
          <Link href="/cupons" className="text-brand-primary underline">
            /cupons
          </Link>
          .
        </p>
      </div>

      <PainelCouponsManager
        coupons={(data ?? []) as PainelCouponRow[]}
        maxCoupons={entitlements.max_coupons}
      />
    </div>
  );
}
