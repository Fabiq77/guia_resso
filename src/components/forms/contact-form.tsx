'use client';

import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { TurnstileWidget } from '@/components/security/turnstile-widget';
import { Button } from '@/components/ui/button';

interface ContactFormProps {
  formType: 'contact' | 'listing_inquiry' | 'advertiser_lead';
  listingId?: string;
  submitLabel?: string;
  messagePlaceholder?: string;
}

export function ContactForm({
  formType,
  listingId,
  submitLabel = 'Enviar mensagem',
  messagePlaceholder = 'Conte brevemente como podemos ajudar...',
}: ContactFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('submitting');
    setFeedback('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          form_type: formType,
          listing_id: listingId ?? null,
          name,
          email,
          phone,
          message,
          turnstile_token: turnstileToken,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setStatus('error');
        setFeedback(data.error || 'Não foi possível enviar sua mensagem.');
        return;
      }
      setStatus('success');
      setFeedback(data.message || 'Mensagem recebida com sucesso!');
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch {
      setStatus('error');
      setFeedback('Erro de conexão ao enviar. Tente novamente.');
    }
  }

  if (status === 'success') {
    return (
      <div className="rounded-2xl border border-status-success/30 bg-status-success/5 p-5 text-sm text-ink-strong">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" />
          <div>
            <p className="font-semibold">Recebido!</p>
            <p className="mt-1 text-ink-muted">{feedback}</p>
            <button
              type="button"
              onClick={() => setStatus('idle')}
              className="mt-3 text-xs font-semibold text-brand-primary underline cursor-pointer"
            >
              Enviar outra mensagem
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      <div>
        <label className="mb-1 block text-xs font-medium text-ink-muted">Nome completo *</label>
        <input
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Seu nome"
          className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">E-mail *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@email.com"
            className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-muted">WhatsApp / Telefone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(11) 99999-9999"
            className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-ink-muted">Mensagem *</label>
        <textarea
          required
          minLength={5}
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={messagePlaceholder}
          className="w-full rounded-xl border border-hairline bg-canvas/50 p-3.5 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
        />
      </div>

      <TurnstileWidget onToken={setTurnstileToken} />

      {status === 'error' && (
        <p className="text-xs font-medium text-status-danger">{feedback}</p>
      )}

      <Button
        type="submit"
        variant="primary"
        size="md"
        className="w-full"
        disabled={status === 'submitting'}
      >
        {status === 'submitting' ? 'Enviando...' : submitLabel}
      </Button>
    </form>
  );
}
