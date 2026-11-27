import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { getLegalPageBySlug } from '@/lib/data/repository';

export async function LegalPageView({
  slug,
  fallbackTitle,
}: {
  slug: string;
  fallbackTitle: string;
}) {
  const page = await getLegalPageBySlug(slug);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <Badge variant="neutral">Transparência &amp; LGPD</Badge>
        <h1 className="font-serif text-3xl font-semibold text-ink-strong sm:text-4xl">
          {page?.title || fallbackTitle}
        </h1>
      </div>

      <Card className="mt-6">
        <CardContent className="pt-6">
          <div className="space-y-4 whitespace-pre-line text-sm leading-relaxed text-ink-muted sm:text-base">
            {page?.content_text ||
              'Documento institucional em atualização. Em caso de dúvidas sobre privacidade ou adesão, entre em contato pelo formulário oficial.'}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
