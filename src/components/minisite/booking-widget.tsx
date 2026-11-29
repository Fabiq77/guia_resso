'use client';

import { useEffect, useState } from 'react';
import { CalendarCheck2, Clock, ExternalLink } from 'lucide-react';
import { trackListingEvent } from '@/components/directory/tracked-contact-actions';
import { TurnstileWidget } from '@/components/security/turnstile-widget';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { BookingSettings } from '@/types/database';

interface SlotOption {
  startsAtIso: string;
  endsAtIso: string;
  label: string;
}

interface CreatedBookingInfo {
  id: string;
  status: string;
  starts_at: string;
  cancellation_token: string;
  google_calendar_url: string;
  ics_url: string;
  cancel_url: string;
  instructions: string | null;
}

function getTodayYmdBrazil(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function BookingWidget({
  listingId,
  listingTitle,
  serviceModes,
  settings,
  isPreview = false,
}: {
  listingId: string;
  listingTitle: string;
  serviceModes: string[];
  settings: BookingSettings;
  isPreview?: boolean;
}) {
  const [date, setDate] = useState(getTodayYmdBrazil);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<SlotOption | null>(null);

  const serviceOptions =
    settings.services.length > 0
      ? settings.services
      : [{ name: 'Atendimento / Consulta', duration_minutes: settings.slot_duration_minutes }];
  const [serviceName, setServiceName] = useState(serviceOptions[0]?.name ?? 'Atendimento');
  const [serviceMode, setServiceMode] = useState(
    serviceModes.includes('online') ? 'online' : serviceModes[0] ?? 'presencial'
  );

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedBookingInfo | null>(null);

  useEffect(() => {
    if (settings.mode !== 'native' || isPreview) return;
    let cancelled = false;
    setLoadingSlots(true);
    setSelectedSlot(null);

    fetch(
      `/api/bookings/slots?listing_id=${encodeURIComponent(listingId)}&date=${encodeURIComponent(date)}`
    )
      .then((res) => res.json())
      .then((json: { ok?: boolean; slots?: SlotOption[] }) => {
        if (!cancelled) {
          setSlots(json.ok && Array.isArray(json.slots) ? json.slots : []);
        }
      })
      .catch(() => {
        if (!cancelled) setSlots([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [date, listingId, settings.mode, isPreview]);

  if (settings.mode === 'external_link' && settings.external_url) {
    return (
      <Card id="agendar" className="border-brand-primary/25">
        <CardContent className="space-y-3 pt-6">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="h-5 w-5 text-brand-primary" />
            <h2 className="font-serif text-xl font-semibold text-ink-strong">
              Agendar horário
            </h2>
          </div>
          {settings.instructions && (
            <p className="text-sm leading-relaxed text-ink-muted">{settings.instructions}</p>
          )}
          <a
            href={settings.external_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              if (!isPreview) trackListingEvent(listingId, 'booking_click');
            }}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover"
          >
            Abrir agenda de {listingTitle}
            <ExternalLink className="h-4 w-4" />
          </a>
        </CardContent>
      </Card>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPreview) return;
    if (!selectedSlot) {
      setError('Escolha um horário disponível acima.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listing_id: listingId,
          service_name: serviceName,
          service_mode: serviceMode,
          starts_at: selectedSlot.startsAtIso,
          client_name: clientName,
          client_email: clientEmail,
          client_phone: clientPhone,
          notes,
          turnstile_token: turnstileToken,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        booking?: CreatedBookingInfo;
      };
      if (!res.ok || !json.ok || !json.booking) {
        setError(json.error ?? 'Não foi possível concluir seu agendamento.');
        return;
      }
      setCreated(json.booking);
    } catch {
      setError('Erro de conexão ao registrar agendamento.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card id="agendar" className="border-brand-primary/25">
      <CardContent className="space-y-4 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="h-5 w-5 text-brand-primary" />
            <h2 className="font-serif text-xl font-semibold text-ink-strong">
              Agendamento Online
            </h2>
          </div>
          <Badge variant="primary">
            <Clock className="h-3 w-3" />
            {settings.slot_duration_minutes} min
          </Badge>
        </div>

        {created ? (
          <div className="space-y-3 rounded-2xl border border-status-success/30 bg-status-success/5 p-4">
            <p className="font-serif text-lg font-semibold text-status-success">
              {created.status === 'confirmed'
                ? 'Horário confirmado!'
                : 'Solicitação de horário recebida!'}
            </p>
            <p className="text-sm text-ink-strong">
              {new Date(created.starts_at).toLocaleString('pt-BR', {
                timeZone: settings.timezone || 'America/Sao_Paulo',
                dateStyle: 'full',
                timeStyle: 'short',
              })}
            </p>
            {created.instructions && (
              <p className="rounded-xl bg-surface p-3 text-xs leading-relaxed text-ink-muted">
                <strong className="text-ink-strong">Instruções:</strong> {created.instructions}
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={created.google_calendar_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center rounded-lg bg-brand-primary px-3 text-xs font-semibold text-white"
              >
                Adicionar ao Google Calendar
              </a>
              <a
                href={created.ics_url}
                className="inline-flex h-9 items-center rounded-lg border border-hairline bg-surface px-3 text-xs font-medium text-ink-strong"
              >
                Baixar .ics
              </a>
              <a
                href={created.cancel_url}
                className="inline-flex h-9 items-center rounded-lg px-2 text-xs text-ink-muted hover:underline"
              >
                Precisa cancelar?
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Data</label>
                <input
                  type="date"
                  value={date}
                  min={getTodayYmdBrazil()}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Serviço</label>
                <select
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                >
                  {serviceOptions.map((srv) => (
                    <option key={srv.name} value={srv.name}>
                      {srv.name}
                      {srv.price ? ` (${srv.price})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Modalidade</label>
                <select
                  value={serviceMode}
                  onChange={(e) => setServiceMode(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                >
                  {(serviceModes.length > 0 ? serviceModes : ['online', 'presencial']).map(
                    (m) => (
                      <option key={m} value={m}>
                        {m === 'online' ? 'Online' : m === 'presencial' ? 'Presencial' : 'Mundial'}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-ink-muted">Horários disponíveis</p>
              {isPreview ? (
                <p className="rounded-xl bg-canvas p-3 text-xs text-ink-muted">
                  Modo de pré-visualização administrativa: o seletor de horários funciona ao vivo no mini-site publicado.
                </p>
              ) : loadingSlots ? (
                <p className="text-xs text-ink-muted">Carregando horários...</p>
              ) : slots.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {slots.map((slot) => {
                    const active = selectedSlot?.startsAtIso === slot.startsAtIso;
                    return (
                      <button
                        key={slot.startsAtIso}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
                          active
                            ? 'border-brand-primary bg-brand-primary text-white'
                            : 'border-hairline bg-canvas text-ink-strong hover:border-brand-primary/40'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-xl bg-canvas p-3 text-xs text-ink-muted">
                  Sem horários livres para esta data. Selecione outro dia.
                </p>
              )}
            </div>

            {selectedSlot && !isPreview && (
              <div className="space-y-3 border-t border-hairline pt-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Seu nome completo *"
                    className="h-10 rounded-xl border border-hairline bg-surface px-3 text-sm"
                  />
                  <input
                    required
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="Seu e-mail *"
                    className="h-10 rounded-xl border border-hairline bg-surface px-3 text-sm"
                  />
                  <input
                    required
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="WhatsApp (com DDD) *"
                    className="h-10 rounded-xl border border-hairline bg-surface px-3 text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Observações breves sobre sua necessidade (opcional)"
                  className="w-full rounded-xl border border-hairline bg-surface p-3 text-sm"
                />
                <TurnstileWidget onToken={setTurnstileToken} />
                {error && <p className="text-xs font-medium text-status-danger">{error}</p>}
                <Button type="submit" disabled={submitting}>
                  {submitting
                    ? 'Confirmando horário...'
                    : `Confirmar horário (${selectedSlot.label})`}
                </Button>
              </div>
            )}
          </form>
        )}
      </CardContent>
    </Card>
  );
}
