import Link from 'next/link';
import { CheckoutButtons } from '@/components/painel/checkout-buttons';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatCurrencyBRL } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export default async function PainelAssinaturaPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const { profile } = await getAuthenticatedProfile();
  const { listing, plans, activePlan } = await getAdvertiserWorkspace(profile.id);

  const admin = createAdminClient();
  const { data: subs } = await admin
    .from('subscriptions')
    .select('id, billing_mode, status, amount_cents, current_period_end, created_at')
    .eq('profile_id', profile.id)
    .order('created_at', { ascending: false })
    .limit(10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">
          Plano &amp; Pagamento
        </h1>
        <p className="text-sm text-ink-muted">
          Contratação transparente via Mercado Pago (assinatura recorrente ou Pix avulso).
        </p>
      </div>

      {status === 'success' && (
        <p className="rounded-xl border border-status-success/30 bg-status-success/10 p-4 text-sm text-status-success">
          Pagamento recebido! Assim que o webhook do Mercado Pago confirmar, seu anúncio será
          publicado automaticamente.
        </p>
      )}

      {listing ? (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-semibold text-ink-strong">
                Escolha ou atualize seu plano
              </h2>
              {activePlan && <Badge variant="primary">Plano selecionado: {activePlan.name}</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            <CheckoutButtons
              listingId={listing.id}
              listingStatus={listing.status}
              plans={plans}
              currentPlanId={listing.plan_id}
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="space-y-3 py-8 text-center">
            <p className="text-sm text-ink-muted">
              Crie e envie seu anúncio para curadoria antes de contratar um plano.
            </p>
            <Link
              href="/painel/anuncio"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white"
            >
              Criar Meu Anúncio
            </Link>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <h2 className="font-serif text-xl font-semibold text-ink-strong">
            Histórico de Cobranças &amp; Assinaturas
          </h2>
        </CardHeader>
        <CardContent>
          {subs && subs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-hairline text-xs text-ink-muted">
                    <th className="py-2 pr-4">Data</th>
                    <th className="py-2 pr-4">Modalidade</th>
                    <th className="py-2 pr-4">Valor</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Vencimento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {subs.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-4 tabular-nums">
                        {new Date(s.created_at).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="py-2.5 pr-4">{s.billing_mode}</td>
                      <td className="py-2.5 pr-4 tabular-nums">
                        {formatCurrencyBRL(s.amount_cents)}
                      </td>
                      <td className="py-2.5 pr-4">{s.status}</td>
                      <td className="py-2.5 tabular-nums">
                        {s.current_period_end
                          ? new Date(s.current_period_end).toLocaleDateString('pt-BR')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-ink-muted">Nenhum pagamento registrado até o momento.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
