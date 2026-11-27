import type { Metadata } from 'next';
import { LegalPageView } from '@/components/layout/legal-page-view';

export const metadata: Metadata = {
  title: 'Termos de Uso',
};

export default function TermosDeUsoPage() {
  return <LegalPageView slug="termos-de-uso" fallbackTitle="Termos de Uso" />;
}
