/**
 * Promote an existing Supabase Auth user to role = 'admin' in public.profiles.
 * Usage: npm run promote:admin -- seu@email.com
 */
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { slugify } from '../src/lib/utils';

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();

  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    console.error('Uso: npm run promote:admin -- usuario@dominio.com');
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error('NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY são obrigatórios no .env.local.');
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let page = 1;
  let matchedUserId: string | null = null;
  let matchedName: string | null = null;

  while (!matchedUserId) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      console.error('Erro ao listar usuários:', error.message);
      process.exit(1);
    }
    const found = data.users.find((u) => u.email?.toLowerCase() === email);
    if (found) {
      matchedUserId = found.id;
      matchedName =
        (found.user_metadata?.full_name as string | undefined)?.trim() ||
        email.split('@')[0] ||
        'Administrador';
      break;
    }
    if (data.users.length < 200) break;
    page++;
  }

  if (!matchedUserId) {
    console.error(`Usuário "${email}" não encontrado no Supabase Auth. Crie a conta primeiro em /cadastrar.`);
    process.exit(1);
  }

  const { data: existing } = await admin
    .from('profiles')
    .select('id, role')
    .eq('auth_user_id', matchedUserId)
    .maybeSingle();

  if (existing) {
    const { error } = await admin
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', existing.id);
    if (error) {
      console.error('Erro ao promover perfil:', error.message);
      process.exit(1);
    }
    console.log(`Perfil ${existing.id} (${email}) promovido para role='admin'.`);
    return;
  }

  const baseSlug = slugify(matchedName || 'admin') || 'admin';
  const { data: created, error } = await admin
    .from('profiles')
    .insert({
      auth_user_id: matchedUserId,
      role: 'admin',
      full_name: matchedName || 'Administrador',
      slug: `${baseSlug}-${matchedUserId.slice(0, 6)}`,
    })
    .select('id')
    .single();

  if (error || !created) {
    console.error('Erro ao criar perfil admin:', error?.message ?? 'unknown');
    process.exit(1);
  }

  console.log(`Perfil admin ${created.id} (${email}) criado com role='admin'.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
