'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

const STORAGE_KEY = 'ressonantes_lgpd_consent_v1';

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  function accept(level: 'all' | 'essential') {
    try {
      window.localStorage.setItem(STORAGE_KEY, level);
    } catch {
      // Ignore storage failures
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Aviso de cookies e privacidade"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-2xl border border-hairline bg-surface p-4 shadow-lg sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">
          Usamos cookies essenciais para funcionamento do guia e métricas anônimas para melhorar
          nossas buscas, conforme nossa{' '}
          <Link href="/politica-de-cookies" className="font-medium text-brand-primary underline">
            Política de Cookies
          </Link>{' '}
          e{' '}
          <Link href="/politicas-de-privacidade" className="font-medium text-brand-primary underline">
            Privacidade (LGPD)
          </Link>
          .
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => accept('essential')}>
            Apenas essenciais
          </Button>
          <Button variant="primary" size="sm" onClick={() => accept('all')}>
            Aceitar
          </Button>
        </div>
      </div>
    </div>
  );
}
