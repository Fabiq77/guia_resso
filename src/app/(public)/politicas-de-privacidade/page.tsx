import type { Metadata } from 'next';
import { LegalPageView } from '@/components/layout/legal-page-view';

export const metadata: Metadata = {
  title: 'Políticas de Privacidade (LGPD)',
};

export default function PoliticasDePrivacidadePage() {
  return (
    <LegalPageView
      slug="politicas-de-privacidade"
      fallbackTitle="Políticas de Privacidade"
    />
  );
}
