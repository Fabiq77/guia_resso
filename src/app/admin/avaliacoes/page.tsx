import { ReviewsModerationManager } from '@/components/admin/reviews-moderation-manager';
import { getAdminReviewsData } from '@/lib/admin/queries';

export const dynamic = 'force-dynamic';

export default async function AdminAvaliacoesPage() {
  const reviews = await getAdminReviewsData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
          Moderação de Avaliações
        </h1>
        <p className="text-sm text-ink-muted">
          Avaliações confirmadas por e-mail entram na fila para aprovação antes de alimentar o AggregateRating público.
        </p>
      </div>

      <ReviewsModerationManager reviews={reviews} />
    </div>
  );
}
