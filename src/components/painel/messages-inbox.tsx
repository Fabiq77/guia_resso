'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Archive, Check, Mail, MessageCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { buildWhatsappUrl } from '@/lib/utils';

export interface PainelMessageItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string | null;
  status: 'new' | 'replied' | 'archived';
  created_at: string;
}

const STATUS_BADGE: Record<
  PainelMessageItem['status'],
  { label: string; variant: 'warning' | 'success' | 'neutral' }
> = {
  new: { label: 'Nova', variant: 'warning' },
  replied: { label: 'Respondida', variant: 'success' },
  archived: { label: 'Arquivada', variant: 'neutral' },
};

export function MessagesInbox({ messages }: { messages: PainelMessageItem[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | PainelMessageItem['status']>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return messages;
    return messages.filter((m) => m.status === filter);
  }, [messages, filter]);

  async function updateStatus(id: string, status: PainelMessageItem['status']) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/painel/messages/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {(['all', 'new', 'replied', 'archived'] as const).map((k) => {
          const count = k === 'all' ? messages.length : messages.filter((m) => m.status === k).length;
          const label = k === 'all' ? 'Todas' : STATUS_BADGE[k].label;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer tabular-nums ${
                filter === k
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
          {filtered.map((m) => {
            const st = STATUS_BADGE[m.status];
            const waUrl = buildWhatsappUrl(
              m.phone,
              `Olá ${m.name}! Recebi sua mensagem pelo Guia Ressonantes Quânticos.`
            );
            return (
              <Card key={m.id}>
                <CardContent className="space-y-3 pt-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={st.variant}>{st.label}</Badge>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {new Date(m.created_at).toLocaleString('pt-BR')}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-ink-strong">
                        {m.name}{' '}
                        <span className="font-normal text-xs text-ink-muted">
                          · {m.email} {m.phone ? `· ${m.phone}` : ''}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-primary px-3 text-xs font-medium text-white"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      )}
                      <a
                        href={`mailto:${m.email}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-xs font-medium text-ink-strong"
                      >
                        <Mail className="h-3.5 w-3.5 text-brand-primary" />
                        E-mail
                      </a>
                      {m.status !== 'replied' && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busyId === m.id}
                          onClick={() => updateStatus(m.id, 'replied')}
                        >
                          <Check className="h-3.5 w-3.5" />
                          Respondida
                        </Button>
                      )}
                      {m.status !== 'archived' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busyId === m.id}
                          onClick={() => updateStatus(m.id, 'archived')}
                        >
                          <Archive className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                  {m.message && (
                    <p className="whitespace-pre-line rounded-xl bg-canvas p-3 text-sm text-ink-strong">
                      {m.message}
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
            Nenhuma mensagem recebida neste filtro.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
