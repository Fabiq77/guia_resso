import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth/auth-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Entrar no Painel do Anunciante',
};

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="mb-6 space-y-2 text-center">
        <Badge variant="primary">Área do Anunciante</Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong">Entrar no Painel</h1>
        <p className="text-sm text-ink-muted">
          Gerencie seu anúncio, fotos, avaliações verificadas e métricas de contato.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <AuthForm mode="login" nextPath={next || '/painel'} />
        </CardContent>
      </Card>
    </div>
  );
}
