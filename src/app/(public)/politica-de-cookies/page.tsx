import type { Metadata } from 'next';
import { LegalPageView } from '@/components/layout/legal-page-view';

export const metadata: Metadata = {
  title: 'Política de Cookies',
};

export default function PoliticaDeCookiesPage() {
  return <LegalPageView slug="politica-de-cookies" fallbackTitle="Política de Cookies" />;
}
