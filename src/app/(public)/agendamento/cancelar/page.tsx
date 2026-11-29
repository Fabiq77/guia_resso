import Link from 'next/link';
import { CancelBookingButton } from '@/components/minisite/cancel-booking-button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function CancelarAgendamentoPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const cleanToken = (token ?? '').trim();

  if (!cleanToken) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <Card>
          <CardContent className="space-y-3 pt-6 text-center">
            <h1 className="font-serif text-2xl font-semibold text-ink-strong">
              Link de cancelamento inválido
            </h1>
            <Link href="/" className="text-sm font-medium text-brand-primary underline">
              Voltar ao Guia
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const admin = createAdminClient();
  const { data: booking } = await admin
    .from('bookings')
    .select('id, service_name, service_mode, starts_at, status, listing:listings(title, slug)')
    .eq('cancellation_token', cleanToken)
    .maybeSingle();

  const lst = booking
    ? Array.isArray(booking.listing)
      ? booking.listing[0]
      : booking.listing
    : null;

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <Card>
        <CardContent className="space-y-4 pt-6">
          <Badge variant="neutral">Gerenciar Agendamento</Badge>
          {!booking ? (
            <>
              <h1 className="font-serif text-2xl font-semibold text-ink-strong">
                Agendamento não encontrado
              </h1>
              <p className="text-sm text-ink-muted">
                Verifique se o link utilizado está completo.
              </p>
            </>
          ) : (
            <>
              <h1 className="font-serif text-2xl font-semibold text-ink-strong">
                Cancelar horário com {lst?.title ?? 'o profissional'}
              </h1>
              <div className="rounded-xl bg-canvas p-4 text-sm space-y-1">
                <p>
                  <strong>Serviço:</strong> {booking.service_name} ({booking.service_mode})
                </p>
                <p>
                  <strong>Data/Hora:</strong>{' '}
                  {new Date(booking.starts_at).toLocaleString('pt-BR', {
                    timeZone: 'America/Sao_Paulo',
                    dateStyle: 'full',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
              {booking.status === 'pending' || booking.status === 'confirmed' ? (
                <CancelBookingButton token={cleanToken} />
              ) : (
                <p className="text-sm text-ink-muted">
                  Este agendamento já não está mais ativo (status: <strong>{booking.status}</strong>).
                </p>
              )}
              {lst?.slug && (
                <Link
                  href={`/profissional/${lst.slug}`}
                  className="inline-block text-xs font-medium text-brand-primary hover:underline"
                >
                  Voltar ao perfil de {lst.title}
                </Link>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
