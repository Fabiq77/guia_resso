'use client';

import { useState } from 'react';
import { Play } from 'lucide-react';

function parseVideoEmbed(url: string): {
  provider: 'youtube' | 'vimeo';
  embedUrl: string;
  thumbUrl: string | null;
} | null {
  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      provider: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
      thumbUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    };
  }

  const vmMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vmMatch) {
    const id = vmMatch[1];
    return {
      provider: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${id}?autoplay=1`,
      thumbUrl: null,
    };
  }

  return null;
}

export function VideoFacade({ url, title }: { url: string; title: string }) {
  const [loaded, setLoaded] = useState(false);
  const parsed = parseVideoEmbed(url);
  if (!parsed) return null;

  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-hairline bg-ink-strong">
      {loaded ? (
        <iframe
          src={parsed.embedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full border-0"
        />
      ) : (
        <button
          type="button"
          onClick={() => setLoaded(true)}
          aria-label={`Reproduzir vídeo: ${title}`}
          className="group relative flex h-full w-full items-center justify-center cursor-pointer"
        >
          {parsed.thumbUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={parsed.thumbUrl}
              alt={title}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover opacity-85 transition-opacity group-hover:opacity-100"
            />
          ) : (
            <div className="h-full w-full bg-brand-primary/90" />
          )}
          <span className="absolute inline-flex h-16 w-16 items-center justify-center rounded-full bg-surface/95 text-brand-primary shadow-lg transition-transform duration-150 group-hover:scale-105">
            <Play className="ml-1 h-7 w-7 fill-brand-primary" />
          </span>
          <span className="absolute bottom-3 left-3 rounded-full bg-ink-strong/75 px-3 py-1 text-xs font-medium text-white">
            Clique para assistir ({parsed.provider === 'youtube' ? 'YouTube' : 'Vimeo'})
          </span>
        </button>
      )}
    </div>
  );
}
