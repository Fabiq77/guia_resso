import { MessagesManager } from '@/components/admin/messages-manager';
import { getAdminMessagesData } from '@/lib/admin/queries';

export const dynamic = 'force-dynamic';

export default async function AdminMensagensPage() {
  const messages = await getAdminMessagesData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
          Caixa de Mensagens &amp; Leads
        </h1>
        <p className="text-sm text-ink-muted">
          Contatos institucionais, consultas em mini-sites e interessados em anunciar capturados com validação Turnstile.
        </p>
      </div>

      <MessagesManager messages={messages} />
    </div>
  );
}
