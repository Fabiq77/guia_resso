import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrencyBRL(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function extractWhatsappDigits(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const phoneParam = raw.match(/phone=([0-9+]+)/i);
  const waMe = raw.match(/wa\.me\/([0-9+]+)/i);
  const candidate = phoneParam?.[1] ?? waMe?.[1] ?? raw;
  const digits = candidate.replace(/\D/g, '');
  if (digits.length < 10) return null;
  return digits.startsWith('55') || digits.length > 11 ? digits : `55${digits}`;
}

export function buildWhatsappUrl(
  rawPhoneOrUrl: string | null | undefined,
  message = 'Olá! Encontrei seu perfil no Guia Comercial Ressonantes Quânticos.'
): string | null {
  const digits = extractWhatsappDigits(rawPhoneOrUrl);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function stripLegacyShortcodes(text: string): string {
  return text
    .replace(/\[elementor-template[^\]]*\]/gi, '')
    .replace(/\[[^\]]{1,80}\]/g, '')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
