import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth/auth-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Cadastrar Conta de Anunciante',
};

export default async function CadastrarPage({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const rawNext = sp.next || '/painel/anuncio';
  const safeNext = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/painel/anuncio';
  const nextWithPlan =
    sp.plano && !safeNext.includes('plano=')
      ? `${safeNext}${safeNext.includes('?') ? '&' : '?'}plano=${encodeURIComponent(sp.plano)}`
      : safeNext;

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="mb-6 space-y-2 text-center">
        <Badge variant="accent">Curadoria Primeiro · Zero Estornos</Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong">Criar Conta</h1>
        <p className="text-sm text-ink-muted">
          Monte seu mini-site e envie para curadoria gratuita antes de contratar um plano.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <AuthForm mode="signup" nextPath={nextWithPlan} />
        </CardContent>
      </Card>
    </div>
  );
}
