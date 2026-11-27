'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, CheckCircle2, Star, Trash2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { AdminReviewItem } from '@/lib/admin/queries';
import type { ReviewStatus } from '@/types/database';

const STATUS_BADGE: Record<
  ReviewStatus,
  { label: string; variant: 'neutral' | 'warning' | 'success' | 'danger' }
> = {
  pending_verification: { label: 'Aguardando e-mail', variant: 'neutral' },
  pending_moderation: { label: 'Aguardando moderação', variant: 'warning' },
  approved: { label: 'Aprovada', variant: 'success' },
  rejected: { label: 'Recusada', variant: 'danger' },
};

export function ReviewsModerationManager({ reviews }: { reviews: AdminReviewItem[] }) {
  const router = useRouter();
  const hasPending = reviews.some((r) => r.status === 'pending_moderation');
  const [filter, setFilter] = useState<'all' | ReviewStatus>(
    hasPending ? 'pending_moderation' : 'all'
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return reviews;
    return reviews.filter((r) => r.status === filter);
  }, [reviews, filter]);

  async function moderate(id: string, status: ReviewStatus) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    if (!window.confirm('Excluir esta avaliação permanentemente?')) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
      if (res.ok) router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'pending_moderation', 'pending_verification', 'approved', 'rejected'] as const).map(
          (st) => {
            const count =
              st === 'all' ? reviews.length : reviews.filter((r) => r.status === st).length;
            const label = st === 'all' ? 'Todas' : STATUS_BADGE[st].label;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer tabular-nums ${
                  filter === st
                    ? 'border-brand-primary bg-brand-primary text-white'
                    : 'border-hairline bg-surface text-ink-muted hover:text-ink-strong'
                }`}
              >
                {label} ({count})
              </button>
            );
          }
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((rev) => {
            const st = STATUS_BADGE[rev.status];
            return (
              <Card key={rev.id}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={st.variant}>{st.label}</Badge>
                        {rev.email_verified && (
                          <Badge variant="primary">
                            <CheckCircle2 className="h-3 w-3" />
                            E-mail verificado
                          </Badge>
                        )}
                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-ink-strong tabular-nums">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star
                              key={idx}
                              className="h-3.5 w-3.5 fill-brand-accent text-brand-accent"
                            />
                          ))}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-ink-strong">
                        {rev.reviewer_name}{' '}
                        <span className="font-normal text-xs text-ink-muted">
                          ({rev.reviewer_email}) ·{' '}
                          {new Date(rev.created_at).toLocaleDateString('pt-BR')}
                        </span>
                      </p>
                      {rev.listing && (
                        <Link
                          href={`/profissional/${rev.listing.slug}`}
                          target="_blank"
                          className="text-xs font-medium text-brand-primary hover:underline"
                        >
                          Anúncio: {rev.listing.title}
                        </Link>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {rev.status !== 'approved' && (
                        <Button
                          size="sm"
                          disabled={busyId === rev.id}
                          onClick={() => moderate(rev.id, 'approved')}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Aprovar
                        </Button>
                      )}
                      {rev.status !== 'rejected' && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === rev.id}
                          onClick={() => moderate(rev.id, 'rejected')}
                        >
                          <X className="h-3.5 w-3.5 text-status-danger" />
                          Rejeitar
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === rev.id}
                        onClick={() => remove(rev.id)}
                        className="text-status-danger hover:bg-status-danger/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <p className="rounded-xl bg-canvas p-3 text-sm leading-relaxed text-ink-strong">
                    {rev.comment}
                  </p>

                  {rev.owner_reply && (
                    <p className="rounded-xl border border-hairline bg-surface p-3 text-xs text-ink-muted">
                      <strong className="text-ink-strong">Resposta do profissional:</strong>{' '}
                      {rev.owner_reply}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-sm text-ink-muted">
            Nenhuma avaliação encontrada neste filtro.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
