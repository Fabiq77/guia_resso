import { CampaignsManager } from '@/components/admin/campaigns-manager';
import { getAdminCampaignsData } from '@/lib/admin/queries';

export const dynamic = 'force-dynamic';

export default async function AdminCampanhasPage() {
  const { campaigns, publishedListings } = await getAdminCampaignsData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
          Campanhas &amp; Ads Internos
        </h1>
        <p className="text-sm text-ink-muted">
          Gerencie slots patrocinados na Home, Categorias e Busca com contabilização real de impressões, cliques e CTR.
        </p>
      </div>

      <CampaignsManager campaigns={campaigns} publishedListings={publishedListings} />
    </div>
  );
}
