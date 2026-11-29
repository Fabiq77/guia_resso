import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { calculateListingQualityScore, resolveListingEntitlements } from '@/lib/entitlements';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import type { Listing, Plan, PlanEntitlements } from '@/types/database';

const ALLOWED_MIMES = new Set(['image/webp', 'image/jpeg', 'image/png', 'image/avif']);
const MAX_FILE_BYTES = 5 * 1024 * 1024;

async function getOwnedListing(userId: string, listingId: string) {
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('id')
    .eq('auth_user_id', userId)
    .maybeSingle();
  if (!profile) return null;

  const { data: listing } = await admin
    .from('listings')
    .select('*, plan:plans(entitlements)')
    .eq('id', listingId)
    .eq('profile_id', profile.id)
    .maybeSingle();

  if (!listing) return null;
  const planObj = Array.isArray(listing.plan) ? listing.plan[0] : listing.plan;
  const entitlements = resolveListingEntitlements(
    planObj as Pick<Plan, 'entitlements'> | null,
    listing.entitlement_overrides as Partial<PlanEntitlements> | null
  );
  return { admin, listing: listing as Listing, entitlements };
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ ok: false, error: 'Não autenticado.' }, { status: 401 });

    const formData = await request.formData();
    const listingId = String(formData.get('listing_id') ?? '');
    const file = formData.get('file');
    const asCover = formData.get('as_cover') === 'true';

    if (!listingId || !(file instanceof File)) {
      return NextResponse.json({ ok: false, error: 'Arquivo inválido.' }, { status: 400 });
    }
    if (!ALLOWED_MIMES.has(file.type)) {
      return NextResponse.json(
        { ok: false, error: 'Formato não permitido. Envie WebP, JPG, PNG ou AVIF.' },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Arquivo excede o limite de 5 MB.' },
        { status: 400 }
      );
    }

    const ctx = await getOwnedListing(user.id, listingId);
    if (!ctx) {
      return NextResponse.json({ ok: false, error: 'Anúncio não encontrado.' }, { status: 404 });
    }

    const { admin, listing, entitlements } = ctx;
    const totalImages = (listing.cover_image_url ? 1 : 0) + listing.gallery_urls.length;
    if (!asCover && totalImages >= entitlements.max_photos) {
      return NextResponse.json(
        {
          ok: false,
          error: `Seu plano atual permite no máximo ${entitlements.max_photos} fotos.`,
        },
        { status: 403 }
      );
    }

    const ext =
      file.type === 'image/webp'
        ? 'webp'
        : file.type === 'image/png'
          ? 'png'
          : file.type === 'image/avif'
            ? 'avif'
            : 'jpg';
    const objectPath = `${user.id}/${listing.id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: upErr } = await admin.storage
      .from('listings-media')
      .upload(objectPath, buffer, { contentType: file.type, upsert: false });

    if (upErr) {
      return NextResponse.json({ ok: false, error: upErr.message }, { status: 500 });
    }

    const publicUrl = admin.storage.from('listings-media').getPublicUrl(objectPath).data.publicUrl;
    const nextCover = asCover || !listing.cover_image_url ? publicUrl : listing.cover_image_url;
    const nextGallery =
      asCover || !listing.cover_image_url
        ? listing.gallery_urls
        : [...listing.gallery_urls, publicUrl];

    const { score } = calculateListingQualityScore({ ...listing, cover_image_url: nextCover });

    await admin
      .from('listings')
      .update({
        cover_image_url: nextCover,
        gallery_urls: nextGallery,
        quality_score: score,
      })
      .eq('id', listing.id);

    revalidatePath('/painel');
    revalidatePath('/painel/midia');
    revalidatePath(`/profissional/${listing.slug}`);
    return NextResponse.json({ ok: true, url: publicUrl });
  } catch {
    return NextResponse.json({ ok: false, error: 'Erro ao enviar imagem.' }, { status: 500 });
  }
}

const patchSchema = z.object({
  listing_id: z.string().uuid(),
  url: z.string().url(),
});

export async function PATCH(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const parsed = patchSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  const ctx = await getOwnedListing(user.id, parsed.data.listing_id);
  if (!ctx) return NextResponse.json({ ok: false }, { status: 404 });

  const { admin, listing } = ctx;
  const remainingGallery = listing.gallery_urls.filter((u) => u !== parsed.data.url);
  if (listing.cover_image_url && listing.cover_image_url !== parsed.data.url) {
    remainingGallery.unshift(listing.cover_image_url);
  }

  await admin
    .from('listings')
    .update({
      cover_image_url: parsed.data.url,
      gallery_urls: remainingGallery,
    })
    .eq('id', listing.id);

  revalidatePath('/painel/midia');
  revalidatePath(`/profissional/${listing.slug}`);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const parsed = patchSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  const ctx = await getOwnedListing(user.id, parsed.data.listing_id);
  if (!ctx) return NextResponse.json({ ok: false }, { status: 404 });

  const { admin, listing } = ctx;
  const nextGallery = listing.gallery_urls.filter((u) => u !== parsed.data.url);
  const nextCover =
    listing.cover_image_url === parsed.data.url
      ? nextGallery.shift() ?? null
      : listing.cover_image_url;

  const { score } = calculateListingQualityScore({ ...listing, cover_image_url: nextCover });

  await admin
    .from('listings')
    .update({
      cover_image_url: nextCover,
      gallery_urls: nextGallery,
      quality_score: score,
    })
    .eq('id', listing.id);

  // Clean up orphaned object in listings-media bucket if owned by this user
  const marker = '/storage/v1/object/public/listings-media/';
  const idx = parsed.data.url.indexOf(marker);
  if (idx !== -1) {
    const objectPath = decodeURIComponent(parsed.data.url.slice(idx + marker.length));
    if (objectPath.startsWith(`${user.id}/`)) {
      await admin.storage.from('listings-media').remove([objectPath]);
    }
  }

  revalidatePath('/painel');
  revalidatePath('/painel/midia');
  revalidatePath(`/profissional/${listing.slug}`);
  return NextResponse.json({ ok: true });
}
