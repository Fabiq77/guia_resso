import { MessagesInbox, type PainelMessageItem } from '@/components/painel/messages-inbox';
import { Card, CardContent } from '@/components/ui/card';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { getAdvertiserWorkspace } from '@/lib/painel/queries';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

export default async function PainelMensagensPage() {
  const { profile } = await getAuthenticatedProfile();
  const { listing } = await getAdvertiserWorkspace(profile.id);

  if (!listing) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-ink-muted">
          Crie seu anúncio primeiro para receber leads e mensagens no painel.
        </CardContent>
      </Card>
    );
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from('contact_submissions')
    .select('id, name, email, phone, message, status, created_at')
    .eq('listing_id', listing.id)
    .eq('form_type', 'listing_inquiry')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">
          Mensagens &amp; Leads
        </h1>
        <p className="text-sm text-ink-muted">
          Contatos enviados diretamente pelo formulário do seu mini-site.
        </p>
      </div>

      <MessagesInbox messages={(data ?? []) as PainelMessageItem[]} />
    </div>
  );
}
