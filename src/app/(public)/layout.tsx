import { Suspense } from 'react';
import { CookieBanner } from '@/components/layout/cookie-banner';
import { NavigationOriginTracker } from '@/components/layout/navigation-origin-tracker';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={null}>
        <NavigationOriginTracker />
      </Suspense>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <CookieBanner />
    </div>
  );
}
