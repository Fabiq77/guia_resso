import { Star } from 'lucide-react';
import { ReviewReplyForm } from '@/components/painel/review-reply-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function PainelAvaliacoesPage() {
  const { profile } = await getAuthenticatedProfile();
  const { listing, entitlements } = await getAdvertiserWorkspace(profile.id);

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://ressonantes.site').replace(/\/$/, '');
  const inviteLink = listing ? `${siteUrl}/profissional/${listing.slug}#avaliar` : null;

  let reviews: {
    id: string;
    reviewer_name: string;
    rating: number;
    comment: string;
    status: string;
    owner_reply: string | null;
    created_at: string;
  }[] = [];

  if (listing) {
    const admin = createAdminClient();
    const { data } = await admin
      .from('reviews')
      .select('id, reviewer_name, rating, comment, status, owner_reply, created_at')
      .eq('listing_id', listing.id)
      .order('created_at', { ascending: false });
    reviews = data ?? [];
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">
          Avaliações Verificadas
        </h1>
        <p className="text-sm text-ink-muted">
          Convide clientes atendidos para avaliar e responda depoimentos aprovados.
        </p>
      </div>

      {inviteLink && (
        <Card>
          <CardHeader>
            <h2 className="font-serif text-lg font-semibold text-ink-strong">
              Link para convidar clientes a avaliar
            </h2>
          </CardHeader>
          <CardContent>
            <code className="block overflow-x-auto rounded-xl border border-hairline bg-canvas px-3.5 py-2.5 text-xs text-brand-primary">
              {inviteLink}
            </code>
          </CardContent>
        </Card>
      )}

      {reviews.length > 0 ? (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <Card key={rev.id}>
              <CardContent className="pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink-strong">
                      {rev.reviewer_name}
                    </span>
                    <Badge variant={rev.status === 'approved' ? 'success' : 'warning'}>
                      {rev.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-4 w-4 fill-brand-accent text-brand-accent"
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-sm text-ink-muted">{rev.comment}</p>
                {rev.owner_reply ? (
                  <p className="mt-3 border-l-2 border-brand-primary pl-3 text-xs text-ink-muted">
                    <strong className="text-brand-primary">Sua resposta:</strong> {rev.owner_reply}
                  </p>
                ) : (
                  rev.status === 'approved' &&
                  entitlements.allow_reviews && <ReviewReplyForm reviewId={rev.id} />
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-sm text-ink-muted">
            Nenhuma avaliação recebida ainda. Compartilhe seu link de avaliação com seus clientes.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
