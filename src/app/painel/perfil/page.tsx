import { ProfileEditor } from '@/components/painel/profile-editor';
import { getAuthenticatedProfile } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function PainelPerfilPage() {
  const { profile } = await getAuthenticatedProfile();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong">Meu Perfil</h1>
        <p className="text-sm text-ink-muted">
          Sua foto e bio aparecem no bloco de autoridade do seu mini-site profissional.
        </p>
      </div>

      <ProfileEditor profile={profile} />
    </div>
  );
}
