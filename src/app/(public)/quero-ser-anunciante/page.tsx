import type { Metadata } from 'next';
import { ShieldCheck } from 'lucide-react';
import { PricingGrid } from '@/components/directory/pricing-grid';
import { ContactForm } from '@/components/forms/contact-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { getPlans } from '@/lib/data/repository';

export const metadata: Metadata = {
  title: 'Quero ser Anunciante — Planos e Curadoria',
  description:
    'Publique seu mini-site no Guia Comercial Ressonantes Quânticos com curadoria antes do pagamento, SEO no Google e métricas reais.',
};

const STEPS = [
  {
    step: '01',
    title: 'Cadastro & Checklist',
    desc: 'Você preenche seu perfil, fotos, áreas de atuação e dores que resolve com nosso guia de qualidade.',
  },
  {
    step: '02',
    title: 'Curadoria Humana Primeiro',
    desc: 'Avaliamos seu anúncio antes de qualquer cobrança — garantindo confiança para quem busca e zero estornos.',
  },
  {
    step: '03',
    title: 'Pagamento & Publicação',
    desc: 'Após aprovado, você escolhe assinatura recorrente ou Pix via Mercado Pago e acompanha views e cliques.',
  },
];

export default async function QueroSerAnunciantePage() {
  const plans = await getPlans();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-3xl space-y-3">
        <Badge variant="accent">
          <ShieldCheck className="h-3.5 w-3.5" />
          Curadoria Primeiro · Sem Surpresas
        </Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-5xl">
          Visibilidade qualificada para o seu trabalho no Google e no WhatsApp.
        </h1>
        <p className="text-base leading-relaxed text-ink-muted">
          Tenha um mini-site rápido, bem indexado e estruturado para converter buscas em
          conversas reais. Você acompanha tudo em tempo real no painel do anunciante.
        </p>
      </div>

      {/* Como funciona em 3 passos */}
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {STEPS.map((s) => (
          <Card key={s.step}>
            <CardContent className="space-y-2 pt-6">
              <span className="font-mono text-xs font-semibold text-brand-accent">
                PASSO {s.step}
              </span>
              <h2 className="font-serif text-xl font-semibold text-ink-strong">{s.title}</h2>
              <p className="text-sm leading-relaxed text-ink-muted">{s.desc}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Planos */}
      <section className="mt-14 space-y-4">
        <h2 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
          Escolha o plano ideal para o seu momento
        </h2>
        <PricingGrid plans={plans} />
      </section>

      {/* Pré-cadastro / Lead */}
      <section id="cadastro-anunciante" className="mt-16 grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <Badge variant="primary">Pré-cadastro &amp; Curadoria</Badge>
          <h2 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
            Envie seu interesse para entrar no Guia
          </h2>
          <p className="text-sm leading-relaxed text-ink-muted">
            Informe sua especialidade, cidade/atendimento online e o plano desejado. Nossa equipe
            retorna com os próximos passos da curadoria.
          </p>
        </div>

        <Card className="lg:col-span-7">
          <CardContent className="pt-6">
            <ContactForm
              formType="advertiser_lead"
              submitLabel="Solicitar entrada na curadoria"
              messagePlaceholder="Ex.: Sou terapeuta / advogado / clínica em São Paulo e atendo online. Tenho interesse no plano Profissional..."
            />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
