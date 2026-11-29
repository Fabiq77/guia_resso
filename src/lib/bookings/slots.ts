import type { BookingSettings, WeekdayKey } from '@/types/database';

export interface AvailableSlot {
  startsAtIso: string;
  endsAtIso: string;
  label: string;
}

const WEEKDAY_FROM_SHORT: Record<string, WeekdayKey> = {
  Mon: 'mon',
  Tue: 'tue',
  Wed: 'wed',
  Thu: 'thu',
  Fri: 'fri',
  Sat: 'sat',
  Sun: 'sun',
};

function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'shortOffset',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT-03:00';
  const m = tzPart.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/);
  if (!m) return -180;
  const sign = m[1] === '+' ? 1 : -1;
  const hours = Number(m[2] ?? 0);
  const mins = Number(m[3] ?? 0);
  return sign * (hours * 60 + mins);
}

function zonedDateTimeToUtc(
  ymd: string,
  hhmm: string,
  timeZone: string
): Date {
  const [year, month, day] = ymd.split('-').map(Number);
  const [hour, minute] = hhmm.split(':').map(Number);
  const approxUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const offsetMin = getTimeZoneOffsetMinutes(approxUtc, timeZone);
  return new Date(approxUtc.getTime() - offsetMin * 60_000);
}

function parseMinutes(hhmm: string): number | null {
  const m = hhmm.match(/^(\d{2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getWeekdayKey(ymd: string, timeZone: string): WeekdayKey {
  const noonUtc = zonedDateTimeToUtc(ymd, '12:00', timeZone);
  const shortDay = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
  }).format(noonUtc);
  return WEEKDAY_FROM_SHORT[shortDay] ?? 'mon';
}

export function computeAvailableSlotsForDate(params: {
  dateYmd: string;
  settings: BookingSettings;
  existingBookings: { starts_at: string; ends_at: string }[];
  now?: Date;
}): AvailableSlot[] {
  const { dateYmd, settings, existingBookings } = params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateYmd)) return [];
  if (!settings.enabled || settings.mode !== 'native') return [];
  if ((settings.blocked_dates ?? []).includes(dateYmd)) return [];

  const tz = settings.timezone || 'America/Sao_Paulo';
  const now = params.now ?? new Date();

  const todayYmd = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);

  if (dateYmd < todayYmd) return [];

  const maxDate = new Date(
    now.getTime() + (settings.max_advance_days ?? 30) * 86400_000
  );
  const maxYmd = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(maxDate);
  if (dateYmd > maxYmd) return [];

  const weekday = getWeekdayKey(dateYmd, tz);
  const dayRule = settings.weekly_availability?.[weekday];
  if (!dayRule || !dayRule.enabled) return [];

  const startMin = parseMinutes(dayRule.start);
  const endMin = parseMinutes(dayRule.end);
  if (startMin === null || endMin === null || endMin <= startMin) return [];

  const breakStartMin = dayRule.break_start ? parseMinutes(dayRule.break_start) : null;
  const breakEndMin = dayRule.break_end ? parseMinutes(dayRule.break_end) : null;

  const duration = Math.max(15, settings.slot_duration_minutes || 60);
  const buffer = Math.max(0, settings.buffer_minutes || 0);
  const step = duration + buffer;
  const minNoticeMs = Math.max(0, settings.min_notice_hours || 0) * 3600_000;
  const minAllowedStartMs = now.getTime() + minNoticeMs;

  const busyRanges = existingBookings.map((b) => ({
    start: new Date(b.starts_at).getTime(),
    end: new Date(b.ends_at).getTime(),
  }));

  const slots: AvailableSlot[] = [];
  for (let cur = startMin; cur + duration <= endMin; cur += step) {
    const slotEnd = cur + duration;
    if (
      breakStartMin !== null &&
      breakEndMin !== null &&
      cur < breakEndMin &&
      slotEnd > breakStartMin
    ) {
      continue;
    }

    const label = formatMinutes(cur);
    const startDate = zonedDateTimeToUtc(dateYmd, label, tz);
    const endDate = new Date(startDate.getTime() + duration * 60_000);

    if (startDate.getTime() < minAllowedStartMs) continue;

    const overlaps = busyRanges.some(
      (b) => startDate.getTime() < b.end && endDate.getTime() > b.start
    );
    if (overlaps) continue;

    slots.push({
      startsAtIso: startDate.toISOString(),
      endsAtIso: endDate.toISOString(),
      label,
    });
  }

  return slots;
}

function formatIcsUtc(iso: string): string {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildIcsContent(params: {
  uid: string;
  title: string;
  description: string;
  startsAtIso: string;
  endsAtIso: string;
  location?: string;
}): string {
  const nowStamp = formatIcsUtc(new Date().toISOString());
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ressonantes Quanticos//Agendamento//PT-BR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${params.uid}@ressonantes.site`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${formatIcsUtc(params.startsAtIso)}`,
    `DTEND:${formatIcsUtc(params.endsAtIso)}`,
    `SUMMARY:${escapeIcsText(params.title)}`,
    `DESCRIPTION:${escapeIcsText(params.description)}`,
    params.location ? `LOCATION:${escapeIcsText(params.location)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  details: string;
  startsAtIso: string;
  endsAtIso: string;
  location?: string;
}): string {
  const dates = `${formatIcsUtc(params.startsAtIso)}/${formatIcsUtc(params.endsAtIso)}`;
  const sp = new URLSearchParams({
    action: 'TEMPLATE',
    text: params.title,
    dates,
    details: params.details,
  });
  if (params.location) sp.set('location', params.location);
  return `https://calendar.google.com/calendar/render?${sp.toString()}`;
}
