'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarCheck2, Check, MessageCircle, Plus, Settings, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { buildWhatsappUrl } from '@/lib/utils';
import type {
  Booking,
  BookingServiceOption,
  BookingSettings,
  BookingStatus,
  WeekdayKey,
  WeeklyAvailabilityDay,
} from '@/types/database';

const WEEKDAYS: { key: WeekdayKey; label: string }[] = [
  { key: 'mon', label: 'Segunda' },
  { key: 'tue', label: 'Terça' },
  { key: 'wed', label: 'Quarta' },
  { key: 'thu', label: 'Quinta' },
  { key: 'fri', label: 'Sexta' },
  { key: 'sat', label: 'Sábado' },
  { key: 'sun', label: 'Domingo' },
];

const STATUS_META: Record<
  BookingStatus,
  { label: string; variant: 'warning' | 'success' | 'danger' | 'neutral' | 'primary' }
> = {
  pending: { label: 'Pendente', variant: 'warning' },
  confirmed: { label: 'Confirmado', variant: 'success' },
  cancelled_by_client: { label: 'Cancelado (cliente)', variant: 'danger' },
  cancelled_by_owner: { label: 'Cancelado (você)', variant: 'danger' },
  completed: { label: 'Concluído', variant: 'primary' },
  no_show: { label: 'Não compareceu', variant: 'neutral' },
};

function defaultWeekly(): Record<WeekdayKey, WeeklyAvailabilityDay> {
  return {
    mon: { enabled: true, start: '09:00', end: '18:00', break_start: '12:00', break_end: '13:00' },
    tue: { enabled: true, start: '09:00', end: '18:00', break_start: '12:00', break_end: '13:00' },
    wed: { enabled: true, start: '09:00', end: '18:00', break_start: '12:00', break_end: '13:00' },
    thu: { enabled: true, start: '09:00', end: '18:00', break_start: '12:00', break_end: '13:00' },
    fri: { enabled: true, start: '09:00', end: '18:00', break_start: '12:00', break_end: '13:00' },
    sat: { enabled: false, start: '09:00', end: '13:00' },
    sun: { enabled: false, start: '09:00', end: '13:00' },
  };
}

export function BookingManager({
  initialSettings,
  initialBookings,
}: {
  initialSettings: BookingSettings | null;
  initialBookings: Booking[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<'agenda' | 'config'>(
    initialSettings ? 'agenda' : 'config'
  );

  // Settings state
  const [enabled, setEnabled] = useState(initialSettings?.enabled ?? false);
  const [mode, setMode] = useState<'native' | 'external_link'>(
    initialSettings?.mode ?? 'native'
  );
  const [externalUrl, setExternalUrl] = useState(initialSettings?.external_url ?? '');
  const [slotDuration, setSlotDuration] = useState(
    String(initialSettings?.slot_duration_minutes ?? 60)
  );
  const [bufferMinutes, setBufferMinutes] = useState(
    String(initialSettings?.buffer_minutes ?? 15)
  );
  const [minNoticeHours, setMinNoticeHours] = useState(
    String(initialSettings?.min_notice_hours ?? 4)
  );
  const [maxAdvanceDays, setMaxAdvanceDays] = useState(
    String(initialSettings?.max_advance_days ?? 30)
  );
  const [confirmationMode, setConfirmationMode] = useState<'manual' | 'auto'>(
    initialSettings?.confirmation_mode ?? 'manual'
  );
  const [instructions, setInstructions] = useState(initialSettings?.instructions ?? '');
  const [weekly, setWeekly] = useState<Record<WeekdayKey, WeeklyAvailabilityDay>>(() => ({
    ...defaultWeekly(),
    ...(initialSettings?.weekly_availability ?? {}),
  }));
  const [blockedDatesText, setBlockedDatesText] = useState(
    (initialSettings?.blocked_dates ?? []).join(', ')
  );
  const [services, setServices] = useState<BookingServiceOption[]>(
    initialSettings?.services && initialSettings.services.length > 0
      ? initialSettings.services
      : [{ name: 'Sessão / Atendimento', price: '', mode: 'ambos' }]
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const blockedDates = blockedDatesText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));

    try {
      const res = await fetch('/api/painel/booking-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled,
          mode,
          external_url: externalUrl.trim() || null,
          slot_duration_minutes: Number(slotDuration) || 60,
          buffer_minutes: Number(bufferMinutes) || 0,
          min_notice_hours: Number(minNoticeHours) || 0,
          max_advance_days: Number(maxAdvanceDays) || 30,
          timezone: 'America/Sao_Paulo',
          weekly_availability: weekly,
          blocked_dates: blockedDates,
          services: services.filter((s) => s.name.trim().length >= 2),
          confirmation_mode: confirmationMode,
          instructions: instructions.trim() || null,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setFeedback(json.error ?? 'Erro ao salvar configurações.');
        return;
      }
      setFeedback('Configurações de agendamento salvas com sucesso.');
      router.refresh();
    } catch {
      setFeedback('Erro de conexão.');
    } finally {
      setSaving(false);
    }
  }

  async function updateBookingStatus(
    id: string,
    status: 'confirmed' | 'cancelled_by_owner' | 'completed' | 'no_show'
  ) {
    setBusyBookingId(id);
    try {
      const res = await fetch(`/api/painel/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) router.refresh();
    } finally {
      setBusyBookingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl border border-hairline bg-surface p-1">
        <button
          type="button"
          onClick={() => setTab('agenda')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer ${
            tab === 'agenda' ? 'bg-brand-primary text-white' : 'text-ink-muted'
          }`}
        >
          <CalendarCheck2 className="h-4 w-4" />
          Agenda &amp; Solicitações ({initialBookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('config')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium cursor-pointer ${
            tab === 'config' ? 'bg-brand-primary text-white' : 'text-ink-muted'
          }`}
        >
          <Settings className="h-4 w-4" />
          Configurações
        </button>
      </div>

      {tab === 'agenda' ? (
        initialBookings.length > 0 ? (
          <div className="space-y-3">
            {initialBookings.map((b) => {
              const st = STATUS_META[b.status];
              const waUrl = buildWhatsappUrl(
                b.client_phone,
                `Olá ${b.client_name}! Sobre seu agendamento (${b.service_name}) no dia ${new Date(b.starts_at).toLocaleDateString('pt-BR')}.`
              );
              return (
                <Card key={b.id}>
                  <CardContent className="space-y-3 pt-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={st.variant}>{st.label}</Badge>
                          <span className="text-xs font-medium text-ink-strong tabular-nums">
                            {new Date(b.starts_at).toLocaleString('pt-BR', {
                              timeZone: 'America/Sao_Paulo',
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })}
                          </span>
                          <span className="text-xs text-ink-muted">
                            · {b.service_name} ({b.service_mode})
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-ink-strong">
                          {b.client_name}{' '}
                          <span className="font-normal text-xs text-ink-muted">
                            · {b.client_phone} · {b.client_email}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hairline bg-canvas px-3 text-xs font-medium text-ink-strong hover:bg-subtle"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-brand-primary" />
                            WhatsApp
                          </a>
                        )}
                        {b.status === 'pending' && (
                          <Button
                            size="sm"
                            disabled={busyBookingId === b.id}
                            onClick={() => updateBookingStatus(b.id, 'confirmed')}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Confirmar
                          </Button>
                        )}
                        {b.status === 'confirmed' && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyBookingId === b.id}
                            onClick={() => updateBookingStatus(b.id, 'completed')}
                          >
                            Concluir
                          </Button>
                        )}
                        {(b.status === 'pending' || b.status === 'confirmed') && (
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyBookingId === b.id}
                            onClick={() => updateBookingStatus(b.id, 'cancelled_by_owner')}
                            className="text-status-danger hover:bg-status-danger/10"
                          >
                            <X className="h-3.5 w-3.5" />
                            Cancelar
                          </Button>
                        )}
                      </div>
                    </div>
                    {b.notes && (
                      <p className="rounded-xl bg-canvas p-3 text-xs text-ink-muted">
                        <strong className="text-ink-strong">Observação do cliente:</strong>{' '}
                        {b.notes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-10 text-center text-sm text-ink-muted">
              Nenhum agendamento recebido ainda. Ative e configure seus horários na aba{' '}
              <strong>Configurações</strong>.
            </CardContent>
          </Card>
        )
      ) : (
        <form onSubmit={saveSettings} className="space-y-6">
          <Card>
            <CardHeader>
              <h2 className="font-serif text-lg font-semibold text-ink-strong">
                Ativação &amp; Modo de Agenda
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-ink-strong cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 accent-brand-primary"
                />
                Exibir widget de agendamento no meu mini-site
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-muted">
                    Modo de agendamento
                  </label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as 'native' | 'external_link')}
                    className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                  >
                    <option value="native">Agenda nativa integrada no Guia</option>
                    <option value="external_link">Link externo (Calendly / Doctoralia / etc.)</option>
                  </select>
                </div>

                {mode === 'external_link' ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      URL da agenda externa *
                    </label>
                    <input
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      placeholder="https://calendly.com/..."
                      className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Confirmação de reserva
                    </label>
                    <select
                      value={confirmationMode}
                      onChange={(e) =>
                        setConfirmationMode(e.target.value as 'manual' | 'auto')
                      }
                      className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                    >
                      <option value="manual">Manual (você confirma cada pedido)</option>
                      <option value="auto">Automática (confirma na hora se livre)</option>
                    </select>
                  </div>
                )}
              </div>

              {mode === 'native' && (
                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Duração (min)
                    </label>
                    <input
                      type="number"
                      min={15}
                      max={240}
                      value={slotDuration}
                      onChange={(e) => setSlotDuration(e.target.value)}
                      className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Intervalo (min)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={bufferMinutes}
                      onChange={(e) => setBufferMinutes(e.target.value)}
                      className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Antecedência mín. (h)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={168}
                      value={minNoticeHours}
                      onChange={(e) => setMinNoticeHours(e.target.value)}
                      className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Janela máx. (dias)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      value={maxAdvanceDays}
                      onChange={(e) => setMaxAdvanceDays(e.target.value)}
                      className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Instruções pós-agendamento (ex.: link de sala online, regras, sinal Pix)
                </label>
                <textarea
                  rows={3}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-surface p-3 text-sm"
                />
              </div>
            </CardContent>
          </Card>

          {mode === 'native' && (
            <>
              <Card>
                <CardHeader>
                  <h2 className="font-serif text-lg font-semibold text-ink-strong">
                    Disponibilidade Semanal (Horário de Brasília)
                  </h2>
                </CardHeader>
                <CardContent className="space-y-3">
                  {WEEKDAYS.map((day) => {
                    const rule = weekly[day.key];
                    return (
                      <div
                        key={day.key}
                        className="grid items-center gap-2 rounded-xl border border-hairline bg-canvas p-3 sm:grid-cols-12"
                      >
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink-strong sm:col-span-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={(e) =>
                              setWeekly((p) => ({
                                ...p,
                                [day.key]: { ...p[day.key], enabled: e.target.checked },
                              }))
                            }
                            className="accent-brand-primary"
                          />
                          {day.label}
                        </label>
                        <div className="flex items-center gap-2 sm:col-span-4">
                          <input
                            type="time"
                            value={rule.start}
                            disabled={!rule.enabled}
                            onChange={(e) =>
                              setWeekly((p) => ({
                                ...p,
                                [day.key]: { ...p[day.key], start: e.target.value },
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                          />
                          <span className="text-xs text-ink-muted">às</span>
                          <input
                            type="time"
                            value={rule.end}
                            disabled={!rule.enabled}
                            onChange={(e) =>
                              setWeekly((p) => ({
                                ...p,
                                [day.key]: { ...p[day.key], end: e.target.value },
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                          />
                        </div>
                        <div className="flex items-center gap-2 sm:col-span-5">
                          <span className="text-[11px] text-ink-muted">Pausa:</span>
                          <input
                            type="time"
                            value={rule.break_start ?? ''}
                            disabled={!rule.enabled}
                            onChange={(e) =>
                              setWeekly((p) => ({
                                ...p,
                                [day.key]: { ...p[day.key], break_start: e.target.value },
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                          />
                          <input
                            type="time"
                            value={rule.break_end ?? ''}
                            disabled={!rule.enabled}
                            onChange={(e) =>
                              setWeekly((p) => ({
                                ...p,
                                [day.key]: { ...p[day.key], break_end: e.target.value },
                              }))
                            }
                            className="h-9 w-full rounded-lg border border-hairline bg-surface px-2 text-xs"
                          />
                        </div>
                      </div>
                    );
                  })}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-muted">
                      Datas bloqueadas (YYYY-MM-DD separadas por vírgula)
                    </label>
                    <input
                      value={blockedDatesText}
                      onChange={(e) => setBlockedDatesText(e.target.value)}
                      placeholder="2026-12-25, 2027-01-01"
                      className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <h2 className="font-serif text-lg font-semibold text-ink-strong">
                    Serviços Agendáveis
                  </h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setServices((prev) => [
                        ...prev,
                        { name: '', price: '', mode: 'ambos' },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Adicionar serviço
                  </Button>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {services.map((srv, idx) => (
                    <div key={idx} className="grid gap-2 sm:grid-cols-12">
                      <input
                        value={srv.name}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it))
                          )
                        }
                        placeholder="Nome do serviço"
                        className="h-9 rounded-lg border border-hairline px-2.5 text-xs sm:col-span-6"
                      />
                      <input
                        value={srv.price ?? ''}
                        onChange={(e) =>
                          setServices((p) =>
                            p.map((it, i) => (i === idx ? { ...it, price: e.target.value } : it))
                          )
                        }
                        placeholder="Valor (opcional)"
                        className="h-9 rounded-lg border border-hairline px-2.5 text-xs sm:col-span-4"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setServices((p) => p.filter((_, i) => i !== idx))}
                        className="text-status-danger sm:col-span-2"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}

          {feedback && <p className="text-sm font-medium text-brand-primary">{feedback}</p>}

          <Button type="submit" disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar configurações de agendamento'}
          </Button>
        </form>
      )}
    </div>
  );
}
