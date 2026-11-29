import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { MinisiteRenderer } from '@/components/minisite/minisite-renderer';
import { requireAdminPage } from '@/lib/auth/admin';
import { getListingDetailForAdminPreview } from '@/lib/data/repository';

export const dynamic = 'force-dynamic';

export default async function AdminListingPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;
  const listing = await getListingDetailForAdminPreview(id);
  if (!listing) notFound();

  return (
    <div className="min-h-screen bg-canvas">
      <div className="sticky top-0 z-40 border-b border-brand-accent/40 bg-[#FFF8EC] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#8A5B17]">
            <ShieldCheck className="h-4 w-4" />
            <span>
              Pré-visualização Administrativa · Status atual:{' '}
              <strong className="uppercase">{listing.status}</strong> · Modelo:{' '}
              <code>{listing.minisite_template}</code>
            </span>
          </div>
          <Link
            href="/admin/anuncios"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-surface px-3 text-xs font-semibold text-ink-strong hover:bg-subtle"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar à Curadoria
          </Link>
        </div>
      </div>

      <MinisiteRenderer listing={listing} isPreview />
    </div>
  );
}
