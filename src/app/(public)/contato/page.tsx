import type { Metadata } from 'next';
import { ContactForm } from '@/components/forms/contact-form';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Contato',
  description: 'Fale com a equipe do Guia Comercial Ressonantes Quânticos.',
};

export default function ContatoPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl space-y-2">
        <Badge variant="primary">Atendimento</Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-4xl">
          Fale Conosco
        </h1>
        <p className="text-sm text-ink-muted sm:text-base">
          Dúvidas sobre anúncios, curadoria, parcerias ou suporte? Envie uma mensagem direta.
        </p>
      </div>

      <Card className="mt-8">
        <CardContent className="pt-6">
          <ContactForm formType="contact" submitLabel="Enviar mensagem" />
        </CardContent>
      </Card>
    </div>
  );
}
