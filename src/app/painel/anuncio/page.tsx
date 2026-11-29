import { ListingEditorForm } from '@/components/painel/listing-editor-form';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';

export const dynamic = 'force-dynamic';

export default async function PainelAnuncioPage({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string; etapa?: string }>;
}) {
  const sp = await searchParams;
  const { profile } = await getAuthenticatedProfile();
  const { categories, plans, listing, verification, entitlements } =
    await getAdvertiserWorkspace(profile.id);

  const preselectedPlan = sp.plano
    ? plans.find((p) => p.slug === sp.plano)?.id ?? null
    : null;
  const initialStep = Math.min(4, Math.max(1, Number(sp.etapa) || 1));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">
          Meu Anúncio · Formulário de Curadoria
        </h1>
        <p className="text-sm text-ink-muted">
          Preencha as 4 etapas com transparência e envie para análise humana antes de qualquer cobrança.
        </p>
      </div>

      <ListingEditorForm
        categories={categories}
        plans={plans}
        initialListing={listing}
        initialVerification={verification}
        entitlements={entitlements}
        preselectedPlanId={preselectedPlan}
        initialStep={initialStep}
      />
    </div>
  );
}
