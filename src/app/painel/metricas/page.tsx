import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function PainelMetricasPage() {
  const { profile } = await getAuthenticatedProfile();
  const { listing, entitlements } = await getAdvertiserWorkspace(profile.id);

  const counts = {
    '7d': { views: 0, whatsapp: 0, social: 0, adImpr: 0, adClicks: 0 },
    '30d': { views: 0, whatsapp: 0, social: 0, adImpr: 0, adClicks: 0 },
    '90d': { views: 0, whatsapp: 0, social: 0, adImpr: 0, adClicks: 0 },
  };

  if (listing) {
    const admin = createAdminClient();
    const now = Date.now();
    const d7 = now - 7 * 86400_000;
    const d30 = now - 30 * 86400_000;
    const since90 = new Date(now - 90 * 86400_000).toISOString();

    const { data: events } = await admin
      .from('analytics_events')
      .select('event_type, created_at')
      .eq('listing_id', listing.id)
      .gte('created_at', since90);

    for (const ev of events ?? []) {
      const ts = new Date(ev.created_at).getTime();
      const buckets: ('7d' | '30d' | '90d')[] = ['90d'];
      if (ts >= d30) buckets.push('30d');
      if (ts >= d7) buckets.push('7d');

      for (const b of buckets) {
        if (ev.event_type === 'listing_view') counts[b].views++;
        else if (ev.event_type === 'whatsapp_click') counts[b].whatsapp++;
        else if (
          ev.event_type === 'instagram_click' ||
          ev.event_type === 'website_click' ||
          ev.event_type === 'phone_click'
        ) {
          counts[b].social++;
        } else if (ev.event_type === 'ad_impression') counts[b].adImpr++;
        else if (ev.event_type === 'ad_click') counts[b].adClicks++;
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">
          Métricas de Conversão
        </h1>
        <p className="text-sm text-ink-muted">
          Dados reais coletados a partir de visualizações e cliques no seu mini-site.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {(['7d', '30d', '90d'] as const).map((win) => {
          const c = counts[win];
          const convRate = c.views > 0 ? ((c.whatsapp / c.views) * 100).toFixed(1) : '0.0';
          return (
            <Card key={win}>
              <CardHeader>
                <h2 className="font-serif text-lg font-semibold text-ink-strong">
                  Últimos {win.replace('d', ' dias')}
                </h2>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm tabular-nums">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Visualizações</span>
                  <strong className="text-ink-strong">{c.views}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Cliques no WhatsApp</span>
                  <strong className="text-brand-primary">{c.whatsapp}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Taxa de conversão WhatsApp</span>
                  <strong className="text-ink-strong">{convRate}%</strong>
                </div>
                {entitlements.analytics_level === 'full' && (
                  <>
                    <div className="flex justify-between border-t border-hairline pt-2">
                      <span className="text-ink-muted">Cliques Redes / Site</span>
                      <strong className="text-ink-strong">{c.social}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Impressões Destaque</span>
                      <strong className="text-ink-strong">{c.adImpr}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Cliques Destaque</span>
                      <strong className="text-ink-strong">{c.adClicks}</strong>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
