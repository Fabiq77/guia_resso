import { CouponsManager } from '@/components/admin/coupons-manager';
import { getAdminCouponsData } from '@/lib/admin/queries';

export const dynamic = 'force-dynamic';

export default async function AdminCuponsPage() {
  const { coupons, listings } = await getAdminCouponsData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
          Gestão de Cupons
        </h1>
        <p className="text-sm text-ink-muted">
          Crie, edite ou desative cupons de desconto vinculados a anunciantes ou campanhas da plataforma.
        </p>
      </div>

      <CouponsManager coupons={coupons} listings={listings} />
    </div>
  );
}
