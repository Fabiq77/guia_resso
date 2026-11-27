'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, MessageCircle, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { AdminMessageItem } from '@/lib/admin/queries';
import { buildWhatsappUrl } from '@/lib/utils';

const TYPE_LABELS: Record<
  AdminMessageItem['form_type'],
  { label: string; variant: 'primary' | 'accent' | 'neutral' }
> = {
  contact: { label: 'Contato geral', variant: 'neutral' },
  listing_inquiry: { label: 'Lead de anúncio', variant: 'primary' },
  advertiser_lead: { label: 'Quero anunciar', variant: 'accent' },
};

export function MessagesManager({ messages }: { messages: AdminMessageItem[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | AdminMessageItem['form_type']>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return messages;
    return messages.filter((m) => m.form_type === filter);
  }, [messages, filter]);

  async function removeMessage(id: string) {
    if (!window.confirm('Excluir esta mensagem?')) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/messages/${id}`, { method: 'DELETE' });
      if (res.ok) router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'listing_inquiry', 'advertiser_lead', 'contact'] as const).map((key) => {
          const count =
            key === 'all' ? messages.length : messages.filter((m) => m.form_type === key).length;
          const label = key === 'all' ? 'Todas' : TYPE_LABELS[key].label;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer tabular-nums ${
                filter === key
                  ? 'border-brand-primary bg-brand-primary text-white'
                  : 'border-hairline bg-surface text-ink-muted hover:text-ink-strong'
              }`}
            >
              {label} ({count})
            </button>
          );
        })}
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((msg) => {
            const meta = TYPE_LABELS[msg.form_type];
            const waUrl = buildWhatsappUrl(
              msg.phone,
              `Olá ${msg.name}, recebemos seu contato no Guia Ressonantes Quânticos.`
            );

            return (
              <Card key={msg.id}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {new Date(msg.created_at).toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-ink-strong">
                        {msg.name}{' '}
                        <span className="font-normal text-xs text-ink-muted">
                          · {msg.email} {msg.phone ? `· ${msg.phone}` : ''}
                        </span>
                      </p>
                      {msg.listing && (
                        <Link
                          href={`/profissional/${msg.listing.slug}`}
                          target="_blank"
                          className="text-xs font-medium text-brand-primary hover:underline"
                        >
                          Anúncio: {msg.listing.title}
                        </Link>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`mailto:${msg.email}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-xs font-medium text-ink-strong hover:bg-subtle"
                      >
                        <Mail className="h-3.5 w-3.5 text-brand-primary" />
                        Responder e-mail
                      </a>
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-primary px-3 text-xs font-medium text-white hover:bg-brand-primary-hover"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === msg.id}
                        onClick={() => removeMessage(msg.id)}
                        className="text-status-danger hover:bg-status-danger/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {msg.message && (
                    <p className="whitespace-pre-line rounded-xl bg-canvas p-3 text-sm leading-relaxed text-ink-strong">
                      {msg.message}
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
            Nenhuma mensagem encontrada neste filtro.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
