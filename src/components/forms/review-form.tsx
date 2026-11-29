'use client';

import { useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { TurnstileWidget } from '@/components/security/turnstile-widget';
import { Button } from '@/components/ui/button';

export function ReviewForm({
  listingId,
  listingTitle,
}: {
  listingId: string;
  listingTitle: string;
}) {
  const [rating, setRating] = useState(5);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [comment, setComment] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    setFeedback('');

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listing_id: listingId,
          reviewer_name: name,
          reviewer_email: email,
          rating,
          comment,
          turnstile_token: turnstileToken,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setStatus('error');
        setFeedback(data.error || 'Não foi possível enviar a avaliação.');
        return;
      }
      setStatus('success');
      setFeedback(data.message || 'Avaliação registrada!');
      setName('');
      setEmail('');
      setComment('');
    } catch {
      setStatus('error');
      setFeedback('Erro de conexão. Tente novamente.');
    }
  }

  if (status === 'success') {
    return (
      <div className="rounded-xl border border-status-success/30 bg-status-success/5 p-4 text-sm">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" />
          <div>
            <p className="font-semibold text-ink-strong">Avaliação enviada</p>
            <p className="mt-1 text-ink-muted">{feedback}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 border-t border-hairline pt-4">
      <p className="text-sm font-semibold text-ink-strong">
        Já foi atendido por {listingTitle}? Deixe sua avaliação
      </p>

      <div className="flex items-center gap-1.5">
        <span className="mr-2 text-xs text-ink-muted">Nota:</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            aria-label={`${n} estrelas`}
            className="p-0.5 cursor-pointer"
          >
            <Star
              className={`h-5 w-5 ${
                n <= rating ? 'fill-brand-accent text-brand-accent' : 'text-hairline'
              }`}
            />
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Seu nome *"
          className="h-10 w-full rounded-xl border border-hairline bg-canvas/50 px-3 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Seu e-mail para confirmação *"
          className="h-10 w-full rounded-xl border border-hairline bg-canvas/50 px-3 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
        />
      </div>

      <textarea
        required
        minLength={10}
        rows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Conte brevemente como foi sua experiência..."
        className="w-full rounded-xl border border-hairline bg-canvas/50 p-3 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
      />

      <TurnstileWidget onToken={setTurnstileToken} />

      {status === 'error' && (
        <p className="text-xs font-medium text-status-danger">{feedback}</p>
      )}

      <Button type="submit" variant="outline" size="sm" disabled={status === 'submitting'}>
        {status === 'submitting' ? 'Enviando...' : 'Enviar avaliação verificada'}
      </Button>
    </form>
  );
}
