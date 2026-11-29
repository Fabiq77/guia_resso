import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { CategoryIcon } from '@/components/directory/category-icon';
import { ListingCard } from '@/components/directory/listing-card';
import { SearchBar } from '@/components/directory/search-bar';
import { SponsoredSlot } from '@/components/directory/sponsored-slot';
import { SpotlightBanner } from '@/components/directory/spotlight-banner';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  getActiveCampaigns,
  getBlogPosts,
  getCategoriesWithCounts,
  getFeaturedListings,
} from '@/lib/data/repository';
import { resolveCategoryPalette } from '@/lib/theme/category-palettes';

export const revalidate = 300;

const INTENT_CHIPS = [
  { label: 'Ansiedade e Terapias', q: 'terapeuta' },
  { label: 'Atendimento Online', mode: 'online' },
  { label: 'Clínica Veterinária', q: 'vet' },
  { label: 'Imóveis e Locação', cat: 'imoveis-e-imobiliarias' },
  { label: 'Estética e Bem-estar', cat: 'beleza-e-estetica' },
  { label: 'Inglês Particular', q: 'inglês' },
];

export default async function HomePage() {
  const [categories, featuredListings, blogPosts, homeCampaigns] = await Promise.all([
    getCategoriesWithCounts(),
    getFeaturedListings(6),
    getBlogPosts(),
    getActiveCampaigns('home_top', { limit: 2 }),
  ]);

  const latestPosts = blogPosts.slice(0, 3);
  const spotlightCampaign = homeCampaigns[0] ?? null;
  const spotlightListing = spotlightCampaign?.listing ?? featuredListings[0] ?? null;

  return (
    <div className="bg-canvas">
      {/* Hero Editorial */}
      <section className="border-b border-hairline bg-gradient-to-b from-canvas to-subtle/40">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="max-w-3xl space-y-5">
            <Badge variant="accent">
              <ShieldCheck className="h-3.5 w-3.5" />
              Curadoria por Confiança · Presencial &amp; Online
            </Badge>
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-ink-strong sm:text-5xl">
              Encontre profissionais e negócios confiáveis para a sua necessidade real.
            </h1>
            <p className="text-base leading-relaxed text-ink-muted sm:text-lg">
              Saúde, terapias integrativas, clínicas, advocacia, imóveis, educação, estética e
              serviços — com perfil verificado, contato direto no WhatsApp e transparência.
            </p>
          </div>

          <div className="mt-8">
            <SearchBar categories={categories} />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-ink-muted">Buscas frequentes:</span>
            {INTENT_CHIPS.map((chip) => {
              const sp = new URLSearchParams();
              if (chip.q) sp.set('q', chip.q);
              if (chip.mode) sp.set('modalidade', chip.mode);
              if (chip.cat) sp.set('categoria', chip.cat);
              return (
                <Link
                  key={chip.label}
                  href={`/ache-aqui?${sp.toString()}`}
                  className="rounded-full border border-hairline bg-surface px-3 py-1 text-xs font-medium text-ink-muted transition-colors hover:border-brand-primary/40 hover:text-brand-primary"
                >
                  {chip.label}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8 Categorias Macro */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        {spotlightListing && (
          <div className="mb-12 space-y-5">
            <SpotlightBanner
              listing={spotlightListing}
              campaignId={spotlightCampaign?.campaign_id}
              eyebrow={spotlightCampaign ? 'Destaque Patrocinado' : 'Profissional em Evidência'}
            />
            {homeCampaigns.length > 1 && (
              <SponsoredSlot campaigns={homeCampaigns.slice(1)} placement="home_top" />
            )}
          </div>
        )}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
              Explore por segmento
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Páginas dedicadas com paleta, filtros e informações específicas de cada área.
            </p>
          </div>
          <Link
            href="/ache-aqui"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
          >
            Ver todo o guia <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const pal = resolveCategoryPalette(cat);
            return (
              <Link
                key={cat.id}
                href={`/categoria/${cat.slug}`}
                className="group rounded-2xl border border-hairline bg-surface p-5 shadow-[0_1px_2px_rgba(22,26,29,0.03)] transition-transform duration-150 hover:-translate-y-0.5 hover:border-brand-primary/40"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: pal.soft_bg,
                      border: `1px solid ${pal.border_tint}`,
                    }}
                  >
                    <CategoryIcon
                      icon={cat.icon}
                      className="h-5 w-5"
                      style={{ color: pal.hero_bg }}
                    />
                  </span>
                  <span className="text-xs font-medium text-ink-muted tabular-nums">
                    {cat.listings_count} {cat.listings_count === 1 ? 'perfil' : 'perfis'}
                  </span>
                </div>
                <h3 className="mt-4 font-serif text-lg font-semibold text-ink-strong group-hover:text-brand-primary">
                  {cat.name}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                  {cat.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Profissionais e Negócios em Destaque */}
      <section className="border-y border-hairline bg-subtle/40">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <Badge variant="primary">Seleção Curada</Badge>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
                Profissionais &amp; Empresas em Destaque
              </h2>
            </div>
            <Link
              href="/ache-aqui"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
            >
              Ver todos os resultados <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      {/* Como funciona a curadoria + Retorno para Anunciantes */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 rounded-3xl border border-hairline bg-surface p-7 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <Badge variant="accent">Para Profissionais e Empresas</Badge>
            <h2 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
              Mais do que um diretório: seu mini-site otimizado para Google e WhatsApp.
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
              Você preenche seu anúncio com nosso checklist de qualidade, passa pela curadoria
              humana antes de qualquer cobrança e acompanha visualizações e cliques em tempo real.
            </p>
            <ul className="grid gap-2.5 pt-2 text-sm text-ink-strong sm:grid-cols-2">
              {[
                'Aprovação antes do pagamento',
                'SEO estruturado (JSON-LD) no Google',
                'Cliques rastreados no WhatsApp',
                'Reviews verificados e cupons',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-hairline bg-canvas p-6 lg:col-span-5">
            <p className="font-serif text-xl font-semibold text-ink-strong">
              Planos a partir de R$ 39,90/mês
            </p>
            <p className="text-sm text-ink-muted">
              Assinatura recorrente no cartão ou pagamento avulso por Pix via Mercado Pago.
            </p>
            <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
              <Link
                href="/quero-ser-anunciante"
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover"
              >
                Ver Planos e Anunciar
              </Link>
              <Link
                href="/cupons"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-hairline bg-surface px-4 text-sm font-medium text-ink-strong hover:bg-subtle"
              >
                Ver Cupons
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Blog Editorial */}
      {latestPosts.length > 0 && (
        <section className="border-t border-hairline bg-subtle/30">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
                  Conteúdos &amp; Descobertas
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Artigos de autoconhecimento, bem-estar, negócios e vida prática.
                </p>
              </div>
              <Link
                href="/blog"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
              >
                Ler o blog <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-7 grid gap-6 md:grid-cols-3">
              {latestPosts.map((post) => (
                <Link key={post.id} href={`/blog/${post.slug}`} className="group">
                  <Card className="h-full overflow-hidden transition-transform duration-150 group-hover:-translate-y-0.5">
                    <div className="relative aspect-[16/10] w-full bg-subtle">
                      {post.cover_image_url ? (
                        <Image
                          src={post.cover_image_url}
                          alt={post.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center font-serif text-2xl text-brand-primary/40">
                          Blog
                        </div>
                      )}
                    </div>
                    <CardContent className="pt-5">
                      {post.category && (
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-accent">
                          {post.category}
                        </span>
                      )}
                      <h3 className="mt-1 font-serif text-lg font-semibold leading-snug text-ink-strong group-hover:text-brand-primary">
                        {post.title}
                      </h3>
                      {post.excerpt && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                          {post.excerpt}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
