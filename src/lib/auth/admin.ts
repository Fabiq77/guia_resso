import 'server-only';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { getAuthenticatedProfile } from '@/lib/auth/session';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Profile } from '@/types/database';

export async function requireAdminPage() {
  const { user, profile } = await getAuthenticatedProfile();
  if (profile.role !== 'admin') {
    redirect('/painel');
  }
  return { user, profile };
}

export async function requireAdminApi(): Promise<
  | {
      ok: true;
      user: { id: string; email?: string };
      profile: Profile;
      admin: ReturnType<typeof createAdminClient>;
    }
  | { ok: false; response: NextResponse }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: 'Não autenticado.' }, { status: 401 }),
    };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('*')
    .eq('auth_user_id', user.id)
    .maybeSingle();

  if (!profile || profile.role !== 'admin') {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: 'Acesso restrito a administradores.' },
        { status: 403 }
      ),
    };
  }

  return { ok: true, user, profile: profile as Profile, admin };
}

export async function resolveListingOwnerEmail(
  admin: ReturnType<typeof createAdminClient>,
  profileId: string,
  fallbackPublicEmail?: string | null
): Promise<string | null> {
  const { data: profile } = await admin
    .from('profiles')
    .select('auth_user_id')
    .eq('id', profileId)
    .maybeSingle();

  if (profile?.auth_user_id) {
    const { data } = await admin.auth.admin.getUserById(profile.auth_user_id);
    if (data.user?.email) {
      return data.user.email;
    }
  }

  return fallbackPublicEmail || null;
}
