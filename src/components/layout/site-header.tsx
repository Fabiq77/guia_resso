'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, ShieldCheck, X } from 'lucide-react';

const NAV_LINKS = [
  { href: '/ache-aqui', label: 'Ache Aqui' },
  { href: '/categoria/saude-e-terapias', label: 'Categorias' },
  { href: '/cupons', label: 'Cupons' },
  { href: '/blog', label: 'Blog' },
  { href: '/contato', label: 'Contato' },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b glass-bar">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-3 group">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary font-serif text-xl font-semibold text-white shadow-sm transition-transform duration-150 group-hover:scale-[1.03]">
            R
          </span>
          <div>
            <p className="font-serif text-base font-semibold leading-tight text-ink-strong sm:text-lg">
              Ressonantes Quânticos
            </p>
            <p className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
              <ShieldCheck className="h-3 w-3 text-brand-accent" />
              Guia Comercial · Curadoria por Confiança
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-5 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-ink-muted transition-colors hover:text-brand-primary"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/painel"
            className="text-sm font-medium text-brand-primary hover:underline"
          >
            Painel
          </Link>
          <Link
            href="/quero-ser-anunciante"
            className="inline-flex h-10 items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand-primary-hover"
          >
            Quero Anunciar
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-surface text-ink-strong md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-hairline bg-surface px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-2 text-sm font-medium text-ink-strong hover:bg-subtle"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/painel"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-2 text-sm font-medium text-brand-primary hover:bg-subtle"
            >
              Painel do Anunciante
            </Link>
            <Link
              href="/quero-ser-anunciante"
              onClick={() => setOpen(false)}
              className="mt-1 inline-flex h-11 items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-medium text-white"
            >
              Quero Anunciar
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
