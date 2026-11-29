'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export function GalleryLightbox({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (images.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="font-serif text-xl font-semibold text-ink-strong">Galeria</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {images.map((imgUrl, idx) => (
          <button
            key={`${imgUrl}-${idx}`}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-hairline bg-subtle text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-primary"
          >
            <Image
              src={imgUrl}
              alt={`${title} - foto ${idx + 1}`}
              fill
              sizes="(max-width: 640px) 100vw, 400px"
              className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          </button>
        ))}
      </div>

      {activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Galeria de ${title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-strong/85 p-4"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-surface p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-subtle">
              <Image
                src={images[activeIndex]}
                alt={`${title} - foto ${activeIndex + 1}`}
                fill
                sizes="(max-width: 1024px) 100vw, 768px"
                className="object-contain"
              />
            </div>

            <div className="mt-2 flex items-center justify-between px-2 py-1 text-xs text-ink-muted">
              <span className="tabular-nums">
                Foto {activeIndex + 1} de {images.length}
              </span>
              <div className="flex items-center gap-2">
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((prev) =>
                          prev === null ? 0 : (prev - 1 + images.length) % images.length
                        )
                      }
                      aria-label="Foto anterior"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-ink-strong hover:bg-subtle cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIndex((prev) =>
                          prev === null ? 0 : (prev + 1) % images.length
                        )
                      }
                      aria-label="Próxima foto"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-ink-strong hover:bg-subtle cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Fechar galeria"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-hairline bg-canvas text-ink-strong hover:bg-subtle cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
