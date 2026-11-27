'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function ReviewReplyForm({ reviewId }: { reviewId: string }) {
  const router = useRouter();
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/painel/reviews/${reviewId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Erro ao enviar resposta.');
        return;
      }
      setReply('');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-2 border-t border-hairline pt-3">
      <textarea
        rows={2}
        required
        minLength={3}
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        placeholder="Escreva uma resposta cordial pública..."
        className="w-full rounded-xl border border-hairline bg-surface p-2.5 text-xs text-ink-strong focus:border-brand-primary focus:outline-none"
      />
      {error && <p className="text-xs text-status-danger">{error}</p>}
      <Button type="submit" size="sm" variant="outline" disabled={busy}>
        {busy ? 'Publicando...' : 'Responder avaliação'}
      </Button>
    </form>
  );
}
