import { ListingEditorForm } from '@/components/painel/listing-editor-form';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';

export const dynamic = 'force-dynamic';

export default async function PainelAnuncioPage() {
  const { profile } = await getAuthenticatedProfile();
  const { categories, plans, listing, entitlements } =
    await getAdvertiserWorkspace(profile.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">Meu Anúncio</h1>
        <p className="text-sm text-ink-muted">
          Preencha os campos do seu segmento e envie para análise da curadoria.
        </p>
      </div>

      <ListingEditorForm
        categories={categories}
        plans={plans}
        initialListing={listing}
        entitlements={entitlements}
      />
    </div>
  );
}
