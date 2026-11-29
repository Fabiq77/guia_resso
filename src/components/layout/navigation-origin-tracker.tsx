'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export const ORIGIN_STORAGE_KEY = 'resso_last_origin';

export function NavigationOriginTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/profissional/')) return;
    try {
      const qs = searchParams.toString();
      const full = qs ? `${pathname}?${qs}` : pathname;
      sessionStorage.setItem(ORIGIN_STORAGE_KEY, full.slice(0, 280));
    } catch {
      // Ignore storage access errors
    }
  }, [pathname, searchParams]);

  return null;
}
