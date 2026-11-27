import Link from 'next/link';

const CATEGORY_LINKS = [
  { href: '/categoria/saude-e-terapias', label: 'Saúde & Terapias' },
  { href: '/categoria/clinicas-e-veterinaria', label: 'Clínicas & Veterinária' },
  { href: '/categoria/advocacia-e-juridico', label: 'Advocacia & Jurídico' },
  { href: '/categoria/imoveis-e-imobiliarias', label: 'Imóveis & Imobiliárias' },
  { href: '/categoria/beleza-e-estetica', label: 'Beleza & Estética' },
  { href: '/categoria/educacao-e-mentoria', label: 'Educação & Mentoria' },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-subtle/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div className="space-y-3">
          <p className="font-serif text-lg font-semibold text-ink-strong">
            Guia Comercial Ressonantes Quânticos
          </p>
          <p className="text-sm leading-relaxed text-ink-muted">
            Plataforma multissegmento com curadoria por confiança para conectar pessoas às
            soluções e profissionais certos, presenciais ou online.
          </p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Explorar Categorias
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            {CATEGORY_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-ink-muted hover:text-brand-primary">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Plataforma
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/ache-aqui" className="text-ink-muted hover:text-brand-primary">
                Buscar no Guia
              </Link>
            </li>
            <li>
              <Link href="/quero-ser-anunciante" className="text-ink-muted hover:text-brand-primary">
                Planos &amp; Anunciar
              </Link>
            </li>
            <li>
              <Link href="/cupons" className="text-ink-muted hover:text-brand-primary">
                Cupons de Desconto
              </Link>
            </li>
            <li>
              <Link href="/blog" className="text-ink-muted hover:text-brand-primary">
                Blog Editorial
              </Link>
            </li>
            <li>
              <Link href="/links" className="text-ink-muted hover:text-brand-primary">
                Links Oficiais
              </Link>
            </li>
            <li>
              <Link href="/contato" className="text-ink-muted hover:text-brand-primary">
                Fale Conosco
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Transparência &amp; LGPD
          </p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/termos-de-uso" className="text-ink-muted hover:text-brand-primary">
                Termos de Uso
              </Link>
            </li>
            <li>
              <Link href="/termos-de-adesao" className="text-ink-muted hover:text-brand-primary">
                Termos de Adesão
              </Link>
            </li>
            <li>
              <Link href="/politicas-de-privacidade" className="text-ink-muted hover:text-brand-primary">
                Política de Privacidade
              </Link>
            </li>
            <li>
              <Link href="/politica-de-cookies" className="text-ink-muted hover:text-brand-primary">
                Política de Cookies
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-hairline bg-canvas/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-ink-muted sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Ressonantes Quânticos · Grupo Rede Quântica.</p>
          <p>Curadoria por Confiança · Presencial &amp; Online</p>
        </div>
      </div>
    </footer>
  );
}
