import 'server-only';
import { redirect } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { slugify } from '@/lib/utils';
import type { Profile } from '@/types/database';

export async function getAuthenticatedProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/entrar');
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from('profiles')
    .select('*')
    .eq('auth_user_id', user.id)
    .maybeSingle();

  if (existing) {
    return { user, profile: existing as Profile };
  }

  const fallbackName =
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    user.email?.split('@')[0] ||
    'Anunciante';
  const baseSlug = slugify(fallbackName) || 'anunciante';
  const uniqueSlug = `${baseSlug}-${user.id.slice(0, 6)}`;

  const { data: created, error } = await admin
    .from('profiles')
    .insert({
      auth_user_id: user.id,
      role: 'advertiser',
      full_name: fallbackName,
      slug: uniqueSlug,
    })
    .select('*')
    .single();

  if (error || !created) {
    throw new Error(`Falha ao carregar perfil do usuário: ${error?.message ?? 'unknown'}`);
  }

  return { user, profile: created as Profile };
}
