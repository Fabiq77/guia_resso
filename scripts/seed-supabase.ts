/**
 * Idempotent Supabase seeder for migrating legacy data from migration/data/*.json
 * and uploading optimized WebP assets from migration/media/ to Supabase Storage.
 *
 * Usage: npm run seed:supabase (requires NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY in .env.local)
 */
import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { calculateListingQualityScore } from '../src/lib/entitlements';
import { extractWhatsappDigits, slugify, stripLegacyShortcodes } from '../src/lib/utils';

interface LegacyListing {
  legacy_wp_id: number;
  legacy_vendor_id: number | null;
  title: string;
  slug: string;
  published_at: string;
  description_text: string;
  excerpt: string;
  categories: string[];
  practice_areas: string[];
  city: string[];
  state: string[];
  country: string[];
  service_mode: string[];
  profession: string[];
  extra_tags: string[];
  featured: boolean;
  hourly_rate: string;
  cover_image_webp: string | null;
  gallery_webp: string[];
  whatsapp_links: string[];
  instagram_links: string[];
  video_urls: string[];
}

interface LegacyVendor {
  legacy_wp_id: number;
  name: string;
  slug: string;
  bio_text: string;
  session_price: string;
  avatar_webp: string | null;
  whatsapp_links: string[];
  instagram_links: string[];
}

interface LegacyBlogPost {
  legacy_wp_id: number;
  title: string;
  slug: string;
  published_at: string;
  excerpt: string;
  content_text: string;
  categories: string[];
  tags: string[];
  cover_image_webp: string | null;
}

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

function mapLegacyCategorySlug(listing: LegacyListing): string {
  const rawCats = listing.categories.join(' ').toLowerCase();
  const title = listing.title.toLowerCase();

  if (title.includes('vet') || title.includes('clínica') || title.includes('clinica')) {
    return 'clinicas-e-veterinaria';
  }
  if (title.includes('estética') || title.includes('estetica') || title.includes('esteticista')) {
    return 'beleza-e-estetica';
  }
  if (rawCats.includes('imóveis') || rawCats.includes('imoveis') || title.includes('imobili')) {
    return 'imoveis-e-imobiliarias';
  }
  if (title.includes('inglês') || title.includes('ingles') || title.includes('professor')) {
    return 'educacao-e-mentoria';
  }
  if (rawCats.includes('estabelecimentos') || title.includes('roupas') || title.includes('quiosque')) {
    return 'comercio-e-moda';
  }
  if (title.includes('investidor') || rawCats.includes('serviços') || rawCats.includes('servicos')) {
    return 'servicos-e-consultoria';
  }
  return 'saude-e-terapias';
}

function normalizeServiceModes(modes: string[]): string[] {
  const out = new Set<string>();
  for (const m of modes) {
    const low = m.toLowerCase();
    if (low.includes('online') || low.includes('virtual')) out.add('online');
    if (low.includes('presencial') || low.includes('físico') || low.includes('fisico')) out.add('presencial');
    if (low.includes('worldwide')) out.add('worldwide');
  }
  if (out.size === 0) out.add('online');
  return Array.from(out);
}

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Configure NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local');
  }

  const supabase = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const mediaRoot = path.join(process.cwd(), 'migration', 'media');
  const dataRoot = path.join(process.cwd(), 'migration', 'data');

  async function uploadWebp(bucket: string, relWebp: string | null): Promise<string | null> {
    if (!relWebp) return null;
    const abs = path.join(mediaRoot, relWebp.replace(/\//g, path.sep));
    if (!fs.existsSync(abs)) return null;
    const storagePath = `legacy/${relWebp.replace(/\\/g, '/').replace(/[^a-zA-Z0-9/._-]/g, '-')}`;
    const fileBytes = fs.readFileSync(abs);
    const { error } = await supabase.storage
      .from(bucket)
      .upload(storagePath, fileBytes, { contentType: 'image/webp', upsert: true });
    if (error) {
      console.warn(`Upload warning (${bucket}/${storagePath}):`, error.message);
      return null;
    }
    return supabase.storage.from(bucket).getPublicUrl(storagePath).data.publicUrl;
  }

  const { data: categories, error: catErr } = await supabase.from('categories').select('id, slug');
  if (catErr || !categories?.length) {
    throw new Error('Execute as migrations SQL 0001..0003 no Supabase antes do seed.');
  }
  const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  const { data: plans } = await supabase.from('plans').select('id, slug');
  const defaultPlanId = plans?.find((p) => p.slug === 'profissional')?.id ?? plans?.[0]?.id ?? null;

  // 1. Upsert 25 vendors into profiles
  const vendors: LegacyVendor[] = JSON.parse(
    fs.readFileSync(path.join(dataRoot, 'vendors.json'), 'utf-8')
  );
  const profileByLegacyVendorId = new Map<number, string>();

  for (const v of vendors) {
    const avatarUrl = await uploadWebp('avatars', v.avatar_webp);
    const cleanBio = stripLegacyShortcodes(v.bio_text || '');
    const waDigits = extractWhatsappDigits(v.whatsapp_links[0]);
    const payload = {
      role: 'advertiser',
      full_name: v.name.trim() || `Anunciante ${v.legacy_wp_id}`,
      slug: v.slug || slugify(v.name) || `anunciante-${v.legacy_wp_id}`,
      bio: cleanBio || null,
      avatar_url: avatarUrl,
      whatsapp: waDigits,
      instagram_url: v.instagram_links[0] ?? null,
      session_price: v.session_price || null,
      legacy_wp_id: v.legacy_wp_id,
    };

    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'legacy_wp_id' })
      .select('id')
      .single();

    if (error) {
      console.warn(`Profile error (${v.slug}):`, error.message);
      continue;
    }
    profileByLegacyVendorId.set(v.legacy_wp_id, data.id);
  }
  console.log(`Profiles upserted: ${profileByLegacyVendorId.size}`);

  // 2. Upsert 26 listings (as published courtesy entries ready for admin curation)
  const listings: LegacyListing[] = JSON.parse(
    fs.readFileSync(path.join(dataRoot, 'listings.json'), 'utf-8')
  );
  let fallbackProfileId = Array.from(profileByLegacyVendorId.values())[0];

  let listingCount = 0;
  for (const l of listings) {
    const profileId =
      (l.legacy_vendor_id ? profileByLegacyVendorId.get(l.legacy_vendor_id) : undefined) ??
      fallbackProfileId;

    if (!profileId) continue;
    fallbackProfileId = fallbackProfileId || profileId;

    const coverUrl = await uploadWebp('listings-media', l.cover_image_webp);
    const galleryUrls: string[] = [];
    for (const g of l.gallery_webp) {
      const gu = await uploadWebp('listings-media', g);
      if (gu) galleryUrls.push(gu);
    }

    const cleanDesc = stripLegacyShortcodes(l.description_text || '');
    const waDigits = extractWhatsappDigits(l.whatsapp_links[0]);
    const serviceMode = normalizeServiceModes(l.service_mode);
    const catSlug = mapLegacyCategorySlug(l);

    const record = {
      profile_id: profileId,
      category_id: catBySlug.get(catSlug) ?? null,
      plan_id: defaultPlanId,
      title: l.title.trim(),
      slug: l.slug || slugify(l.title),
      status: 'published' as const,
      is_courtesy: true,
      short_description: stripLegacyShortcodes(l.excerpt || '').slice(0, 240) || null,
      description: cleanDesc || null,
      profession: l.profession[0] ?? null,
      practice_areas: Array.from(new Set([...l.practice_areas, ...l.extra_tags])).filter(Boolean),
      service_mode: serviceMode,
      country: l.country[0] ?? 'Brasil',
      state: l.state[0] ?? null,
      city: l.city[0] ?? null,
      whatsapp: waDigits,
      instagram_url: l.instagram_links[0] ?? null,
      session_price: l.hourly_rate ? `R$ ${l.hourly_rate}` : null,
      cover_image_url: coverUrl,
      gallery_urls: galleryUrls,
      video_urls: l.video_urls,
      featured: l.featured,
      legacy_wp_id: l.legacy_wp_id,
      published_at: new Date(l.published_at.replace(' ', 'T') + 'Z').toISOString(),
    };

    const { score } = calculateListingQualityScore(record);

    const { error } = await supabase
      .from('listings')
      .upsert({ ...record, quality_score: score }, { onConflict: 'legacy_wp_id' });

    if (error) {
      console.warn(`Listing error (${l.slug}):`, error.message);
      continue;
    }
    listingCount++;
  }
  console.log(`Listings upserted: ${listingCount}`);

  // 3. Upsert 7 blog posts
  const blogPosts: LegacyBlogPost[] = JSON.parse(
    fs.readFileSync(path.join(dataRoot, 'blog_posts.json'), 'utf-8')
  );
  let blogCount = 0;
  for (const b of blogPosts) {
    const coverUrl = await uploadWebp('blog-media', b.cover_image_webp);
    const { error } = await supabase.from('blog_posts').upsert(
      {
        title: b.title.trim(),
        slug: b.slug || slugify(b.title),
        excerpt: stripLegacyShortcodes(b.excerpt || '') || null,
        content_markdown: stripLegacyShortcodes(b.content_text || ''),
        cover_image_url: coverUrl,
        category: b.categories[0] ?? 'Geral',
        tags: b.tags,
        status: 'published',
        legacy_wp_id: b.legacy_wp_id,
        published_at: new Date(b.published_at.replace(' ', 'T') + 'Z').toISOString(),
      },
      { onConflict: 'legacy_wp_id' }
    );
    if (error) {
      console.warn(`Blog error (${b.slug}):`, error.message);
      continue;
    }
    blogCount++;
  }
  console.log(`Blog posts upserted: ${blogCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
