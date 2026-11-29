'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function CancelBookingButton({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCancel() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/bookings/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? 'Não foi possível cancelar o agendamento.');
        return;
      }
      setDone(true);
    } catch {
      setError('Erro de conexão.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p className="rounded-xl border border-status-success/30 bg-status-success/10 p-4 text-sm font-medium text-status-success">
        Agendamento cancelado com sucesso. O profissional foi notificado por e-mail.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {error && <p className="text-xs font-medium text-status-danger">{error}</p>}
      <Button
        variant="outline"
        disabled={busy}
        onClick={handleCancel}
        className="border-status-danger/40 text-status-danger hover:bg-status-danger/10"
      >
        {busy ? 'Cancelando...' : 'Confirmar cancelamento do horário'}
      </Button>
    </div>
  );
}
