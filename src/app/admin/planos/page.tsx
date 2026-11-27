import { PlansManager } from '@/components/admin/plans-manager';
import { getAdminPlansData } from '@/lib/admin/queries';

export const dynamic = 'force-dynamic';

export default async function AdminPlanosPage() {
  const plans = await getAdminPlansData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
          Planos &amp; Entitlements
        </h1>
        <p className="text-sm text-ink-muted">
          Configure preços (mensal, trimestral, anual), IDs de assinatura do Mercado Pago e permissões JSONB aplicadas em toda a plataforma.
        </p>
      </div>

      <PlansManager plans={plans} />
    </div>
  );
}
