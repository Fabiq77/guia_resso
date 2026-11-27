import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Confirmação de Avaliação',
};

export default async function ConfirmReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  let confirmed = false;
  let listingSlug: string | null = null;
  let listingTitle: string | null = null;

  if (token && /^[a-f0-9]{20,80}$/i.test(token)) {
    const admin = createAdminClient();
    const { data: review } = await admin
      .from('reviews')
      .select('id, status, listing:listings(slug, title)')
      .eq('verification_token', token)
      .maybeSingle();

    if (review) {
      await admin
        .from('reviews')
        .update({
          email_verified: true,
          status: review.status === 'approved' ? 'approved' : 'pending_moderation',
          verification_token: null,
        })
        .eq('id', review.id);

      const lst = Array.isArray(review.listing) ? review.listing[0] : review.listing;
      listingSlug = lst?.slug ?? null;
      listingTitle = lst?.title ?? null;
      confirmed = true;
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:px-6">
      <Card>
        <CardContent className="space-y-4 pt-8 text-center">
          {confirmed ? (
            <>
              <CheckCircle2 className="mx-auto h-10 w-10 text-status-success" />
              <Badge variant="success">E-mail Verificado</Badge>
              <h1 className="font-serif text-2xl font-semibold text-ink-strong">
                Avaliação confirmada!
              </h1>
              <p className="text-sm text-ink-muted">
                Seu depoimento{listingTitle ? ` para ${listingTitle}` : ''} foi verificado e
                enviado para moderação da nossa curadoria antes de aparecer no perfil.
              </p>
              <div className="pt-2">
                <Link
                  href={listingSlug ? `/profissional/${listingSlug}` : '/ache-aqui'}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white"
                >
                  Voltar ao perfil
                </Link>
              </div>
            </>
          ) : (
            <>
              <XCircle className="mx-auto h-10 w-10 text-status-danger" />
              <h1 className="font-serif text-2xl font-semibold text-ink-strong">
                Link inválido ou já utilizado
              </h1>
              <p className="text-sm text-ink-muted">
                Não encontramos uma avaliação pendente com este código de confirmação.
              </p>
              <div className="pt-2">
                <Link
                  href="/ache-aqui"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-hairline bg-canvas px-5 text-sm font-semibold text-ink-strong"
                >
                  Explorar o Guia
                </Link>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
