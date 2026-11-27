import Link from 'next/link';
import { MediaManager } from '@/components/painel/media-manager';
import { Card, CardContent } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';

export const dynamic = 'force-dynamic';

export default async function PainelMidiaPage() {
  const { profile } = await getAuthenticatedProfile();
  const { listing, entitlements } = await getAdvertiserWorkspace(profile.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">Fotos &amp; Mídia</h1>
        <p className="text-sm text-ink-muted">
          Gerencie a imagem de capa e a galeria respeitando o limite do seu plano.
        </p>
      </div>

      {listing ? (
        <MediaManager
          listingId={listing.id}
          coverUrl={listing.cover_image_url}
          galleryUrls={listing.gallery_urls}
          maxPhotos={entitlements.max_photos}
        />
      ) : (
        <Card>
          <CardContent className="space-y-3 py-8 text-center">
            <p className="text-sm text-ink-muted">
              Crie primeiro os dados básicos do seu anúncio antes de enviar fotos.
            </p>
            <Link
              href="/painel/anuncio"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white"
            >
              Ir para Meu Anúncio
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
