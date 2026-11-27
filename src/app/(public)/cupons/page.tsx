import type { Metadata } from 'next';
import Link from 'next/link';
import { CouponCard } from '@/components/directory/coupon-card';
import { Badge } from '@/components/ui/badge';
import { getActiveCoupons } from '@/lib/data/repository';

export const metadata: Metadata = {
  title: 'Cupons de Desconto e Benefícios',
  description:
    'Condições especiais e cupons exclusivos oferecidos por profissionais e empresas do Guia Ressonantes Quânticos.',
};

export default async function CuponsPage() {
  const coupons = await getActiveCoupons();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-3xl space-y-2">
        <Badge variant="accent">Benefícios Exclusivos</Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-4xl">
          Cupons do Guia
        </h1>
        <p className="text-sm text-ink-muted sm:text-base">
          Copie o código e apresente no WhatsApp ou agendamento direto com o profissional.
        </p>
      </div>

      {coupons.length > 0 ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {coupons.map((cp) => (
            <CouponCard key={cp.id} coupon={cp} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-hairline bg-surface p-8 text-center">
          <p className="font-serif text-xl font-semibold text-ink-strong">
            Nenhum cupom ativo no momento.
          </p>
          <Link
            href="/ache-aqui"
            className="mt-4 inline-flex h-10 items-center rounded-xl bg-brand-primary px-5 text-sm font-medium text-white"
          >
            Explorar profissionais
          </Link>
        </div>
      )}
    </div>
  );
}
