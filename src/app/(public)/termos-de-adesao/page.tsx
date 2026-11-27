import type { Metadata } from 'next';
import { LegalPageView } from '@/components/layout/legal-page-view';

export const metadata: Metadata = {
  title: 'Termos de Adesão do Anunciante',
};

export default function TermosDeAdesaoPage() {
  return <LegalPageView slug="termos-de-adesao" fallbackTitle="Termos de Adesão" />;
}
