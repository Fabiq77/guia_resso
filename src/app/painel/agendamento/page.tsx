import Link from 'next/link';
import { CalendarCheck2, Lock } from 'lucide-react';
import { BookingManager } from '@/components/painel/booking-manager';
import { Card, CardContent } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Booking, BookingSettings } from '@/types/database';

export const dynamic = 'force-dynamic';

export default async function PainelAgendamentoPage() {
  const { profile } = await getAuthenticatedProfile();
  const { listing, activePlan, entitlements } = await getAdvertiserWorkspace(profile.id);

  if (!listing) {
    return (
      <Card>
        <CardContent className="space-y-3 py-10 text-center">
          <h1 className="font-serif text-2xl font-semibold text-ink-strong">
            Cadastre seu anúncio primeiro
          </h1>
          <p className="text-sm text-ink-muted">
            Crie seu anúncio em Meu Anúncio para ativar sua agenda online.
          </p>
          <Link
            href="/painel/anuncio"
            className="inline-flex h-10 items-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white"
          >
            Ir para Meu Anúncio
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!entitlements.allow_booking) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink-strong">
            Agendamento Online
          </h1>
          <p className="text-sm text-ink-muted">
            Receba solicitações e reservas de horários diretamente no seu mini-site.
          </p>
        </div>

        <Card className="border-brand-accent/40">
          <CardContent className="space-y-4 pt-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-accent/15 px-3 py-1 text-xs font-semibold text-[#8A5B17]">
              <Lock className="h-3.5 w-3.5" />
              Recurso disponível nos planos Profissional e Destaque
            </div>
            <h2 className="font-serif text-xl font-semibold text-ink-strong">
              Seu plano atual ({activePlan?.name ?? 'Essencial'}) não possui agendamento online habilitado
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              Ao ativar o agendamento, seus clientes visualizam seus horários disponíveis, escolhem o serviço, recebem convite (.ics / Google Calendar) e você confirma ou gerencia tudo por aqui.
            </p>
            <Link
              href="/painel/assinatura"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover"
            >
              <CalendarCheck2 className="h-4 w-4" />
              Fazer upgrade de plano
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const admin = createAdminClient();
  const [{ data: settings }, { data: bookings }] = await Promise.all([
    admin.from('booking_settings').select('*').eq('listing_id', listing.id).maybeSingle(),
    admin
      .from('bookings')
      .select('*')
      .eq('listing_id', listing.id)
      .order('starts_at', { ascending: false }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">
          Agendamento Online
        </h1>
        <p className="text-sm text-ink-muted">
          Gerencie solicitações recebidas e configure sua grade de atendimento para{' '}
          <strong className="text-ink-strong">{listing.title}</strong>.
        </p>
      </div>

      <BookingManager
        initialSettings={(settings as BookingSettings | null) ?? null}
        initialBookings={(bookings ?? []) as Booking[]}
      />
    </div>
  );
}
