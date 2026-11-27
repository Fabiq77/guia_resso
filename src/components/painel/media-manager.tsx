'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Star, Trash2, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface MediaManagerProps {
  listingId: string;
  coverUrl: string | null;
  galleryUrls: string[];
  maxPhotos: number;
}

export function MediaManager({
  listingId,
  coverUrl,
  galleryUrls,
  maxPhotos,
}: MediaManagerProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const allUrls = [
    ...(coverUrl ? [{ url: coverUrl, isCover: true }] : []),
    ...galleryUrls.map((url) => ({ url, isCover: false })),
  ];
  const remaining = Math.max(0, maxPhotos - allUrls.length);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');

    try {
      const fd = new FormData();
      fd.append('listing_id', listingId);
      fd.append('file', file);
      fd.append('as_cover', coverUrl ? 'false' : 'true');

      const res = await fetch('/api/painel/media', { method: 'POST', body: fd });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Erro ao enviar imagem.');
        return;
      }
      router.refresh();
    } catch {
      setError('Erro de conexão no upload.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  async function setAsCover(url: string) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/painel/media', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: listingId, url }),
      });
      if (!res.ok) setError('Não foi possível alterar a capa.');
      else router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto(url: string) {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/painel/media', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listing_id: listingId, url }),
      });
      if (!res.ok) setError('Não foi possível remover a imagem.');
      else router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 pt-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-ink-strong tabular-nums">
              Uso do plano: {allUrls.length} de {maxPhotos} fotos
            </p>
            <p className="text-xs text-ink-muted">
              Aceita WebP, JPG, PNG ou AVIF (máx. 5 MB por imagem).
            </p>
          </div>

          <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white hover:bg-brand-primary-hover">
            <Upload className="h-4 w-4" />
            <span>{busy ? 'Enviando...' : remaining > 0 ? 'Enviar foto' : 'Limite atingido'}</span>
            <input
              type="file"
              accept="image/webp,image/jpeg,image/png,image/avif"
              disabled={busy || remaining <= 0}
              onChange={handleUpload}
              className="sr-only"
            />
          </label>
        </CardContent>
      </Card>

      {error && (
        <p className="rounded-xl border border-status-danger/30 bg-status-danger/10 px-4 py-2.5 text-xs font-medium text-status-danger">
          {error}
        </p>
      )}

      {allUrls.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {allUrls.map((item) => (
            <Card key={item.url} className="overflow-hidden">
              <div className="relative aspect-[16/10] bg-subtle">
                <Image
                  src={item.url}
                  alt="Imagem do anúncio"
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-cover"
                />
                {item.isCover && (
                  <div className="absolute left-3 top-3">
                    <Badge variant="accent" className="bg-surface/95">
                      Capa
                    </Badge>
                  </div>
                )}
              </div>
              <CardContent className="flex items-center justify-between gap-2 pt-4">
                {!item.isCover ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => setAsCover(item.url)}
                  >
                    <Star className="h-3.5 w-3.5" />
                    Definir capa
                  </Button>
                ) : (
                  <span className="text-xs font-medium text-ink-muted">Imagem principal</span>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => removePhoto(item.url)}
                  aria-label="Remover imagem"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-status-danger cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-sm text-ink-muted">
            Nenhuma foto enviada ainda. Envie sua imagem de capa acima.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
