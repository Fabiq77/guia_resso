import { ListingsModerationManager } from '@/components/admin/listings-moderation-manager';
import { getAdminListingsData } from '@/lib/admin/queries';

export const dynamic = 'force-dynamic';

export default async function AdminAnunciosPage() {
  const { listings, categories, plans } = await getAdminListingsData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
          Curadoria &amp; Gestão de Anúncios
        </h1>
        <p className="text-sm text-ink-muted">
          Aprove para pagamento, libere como Cortesia com prazo opcional, solicite ajustes ou configure plano e overrides por anúncio.
        </p>
      </div>

      <ListingsModerationManager
        listings={listings}
        categories={categories}
        plans={plans}
      />
    </div>
  );
}
