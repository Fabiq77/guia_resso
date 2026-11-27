"""
Extracts clean structured data (listings, vendors, blog posts, legal pages) from the
2023-05-25 UpdraftPlus SQL dump (which retains all 2022 + 2023 ListingHive records)
and converts referenced media into optimized WebP images under migration/media/.
"""
import gzip
import html
import io
import json
import os
import re
import zipfile
from PIL import Image

BASE_ROOT = r'c:\Users\Fabiana\resso'
SQL_GZ = os.path.join(
    BASE_ROOT,
    'backup-atual',
    'backup_2023-05-25-1829_Guia_ComercialRessonantes_Qun_1d2388ae2127-db.gz',
)
UPLOADS_DIR = os.path.join(BASE_ROOT, 'site', 'wp-content', 'uploads')
ZIP_SOURCES = [
    (os.path.join(BASE_ROOT, 'ressonantes.site_wpvivid-63568847250cf_2022-10-24-09-42_backup_all.part001.zip'),
     'ressonantes.site_wpvivid-63568847250cf_2022-10-24-09-42_backup_uploads.part001.zip'),
    (os.path.join(BASE_ROOT, 'ressonantes.site_wpvivid-63568847250cf_2022-10-24-09-42_backup_all.part003.zip'),
     'ressonantes.site_wpvivid-63568847250cf_2022-10-24-09-42_backup_uploads.part002.zip'),
    (os.path.join(BASE_ROOT, 'backup-atual', 'backup_2023-05-25-1829_Guia_ComercialRessonantes_Qun_1d2388ae2127-uploads2.zip'),
     None),
    (os.path.join(BASE_ROOT, 'backup-atual', 'backup_2023-05-25-1829_Guia_ComercialRessonantes_Qun_1d2388ae2127-others.zip'),
     None),
    (os.path.join(BASE_ROOT, 'backup-atual', 'backup_2023-05-14-1853_Guia_ComercialRessonantes_Qun_c8973a3c92dc-others.zip'),
     None),
]

OUT_BASE = os.path.join(BASE_ROOT, 'plataforma', 'migration')
OUT_DATA = os.path.join(OUT_BASE, 'data')
OUT_MEDIA = os.path.join(OUT_BASE, 'media')


def parse_sql_values(raw: str, table_name: str) -> list[list[str]]:
    rows = []
    pat = re.compile(rf"INSERT INTO `{re.escape(table_name)}`[^V]*VALUES\s*", re.I)
    pos = 0
    n = len(raw)
    while True:
        m = pat.search(raw, pos)
        if not m:
            break
        i = m.end()
        while i < n:
            while i < n and raw[i] in ' \t\r\n,':
                i += 1
            if i >= n or raw[i] == ';':
                pos = i + 1
                break
            if raw[i] != '(':
                pos = i + 1
                break
            i += 1
            fields = []
            while i < n:
                while i < n and raw[i] in ' \t\r\n':
                    i += 1
                if i < n and raw[i] == "'":
                    i += 1
                    buf = []
                    while i < n:
                        ch = raw[i]
                        if ch == '\\' and i + 1 < n:
                            nxt = raw[i + 1]
                            if nxt == 'n':
                                buf.append('\n')
                            elif nxt == 'r':
                                buf.append('\r')
                            elif nxt == 't':
                                buf.append('\t')
                            else:
                                buf.append(nxt)
                            i += 2
                        elif ch == "'":
                            if i + 1 < n and raw[i + 1] == "'":
                                buf.append("'")
                                i += 2
                            else:
                                i += 1
                                break
                        else:
                            buf.append(ch)
                            i += 1
                    fields.append(''.join(buf))
                else:
                    start = i
                    while i < n and raw[i] not in ',)':
                        i += 1
                    fields.append(raw[start:i].strip())
                while i < n and raw[i] in ' \t\r\n':
                    i += 1
                if i < n and raw[i] == ',':
                    i += 1
                elif i < n and raw[i] == ')':
                    i += 1
                    break
            rows.append(fields)
    return rows


def clean_html_text(s: str) -> str:
    if not s:
        return ''
    s = re.sub(r'<!--.*?-->', ' ', s, flags=re.S)
    s = re.sub(r'<(?:br|p|div|li|h[1-6])\b[^>]*>', '\n', s, flags=re.I)
    s = re.sub(r'<[^>]+>', '', s)
    s = html.unescape(s)
    lines = [re.sub(r'[ \t]+', ' ', ln).strip() for ln in s.splitlines()]
    return '\n'.join(ln for ln in lines if ln).strip()


def extract_contacts_and_videos(raw_text: str) -> dict:
    wa_matches = re.findall(r'https?://(?:api\.whatsapp\.com/send[^\s"\'<>]+|wa\.me/[^\s"\'<>]+)', raw_text, re.I)
    ig_matches = re.findall(r'https?://(?:www\.)?instagram\.com/[A-Za-z0-9_.-]+/?', raw_text, re.I)
    yt_matches = re.findall(r'https?://(?:www\.)?(?:youtube\.com/(?:watch\?v=|embed/|shorts/)|youtu\.be/)[A-Za-z0-9_-]+', raw_text, re.I)
    vm_matches = re.findall(r'https?://(?:player\.)?vimeo\.com/(?:video/)?\d+', raw_text, re.I)
    return {
        'whatsapp_links': sorted(set(wa_matches)),
        'instagram_links': sorted(set(ig_matches)),
        'video_urls': sorted(set(yt_matches + vm_matches)),
    }


def build_zip_index():
    """Returns resolver index for relative upload paths (including webp-express mirrors in others.zip)."""
    open_zips = []
    index = {}  # rel_lower -> (zip_obj, member_name)
    sized_index = {}  # base_no_ext_lower -> list of (zip_obj, member_name)
    prefixes = [
        'uploads/',
        'webp-express/webp-images/uploads/',
        'webp-express-old/webp-images/uploads/',
        'webp-express/webp-images-bigger-than-source/uploads/',
        'smush-webp/uploads/',
    ]
    for outer_path, inner_name in ZIP_SOURCES:
        if not os.path.isfile(outer_path):
            continue
        zo = zipfile.ZipFile(outer_path, 'r')
        if inner_name:
            zf = zipfile.ZipFile(io.BytesIO(zo.read(inner_name)), 'r')
            open_zips.extend([zo, zf])
        else:
            zf = zo
            open_zips.append(zo)
        for name in zf.namelist():
            norm = name.replace('\\', '/')
            if norm.endswith('/'):
                continue
            for pref in prefixes:
                if norm.startswith(pref):
                    rel = norm[len(pref):]
                    rel_low = rel.lower()
                    index.setdefault(rel_low, (zf, name))
                    if rel_low.endswith('.webp'):
                        # Map e.g. '2022/11/foo.png.webp' -> '2022/11/foo.png'
                        orig_low = rel_low[:-5]
                        index.setdefault(orig_low, (zf, name))
                        # Also map stripped size variants e.g. foo-1080x800.png.webp -> foo.png
                        m_sz = re.match(r'^(.+)-\d+x\d+(\.[a-z0-9]+)\.webp$', rel_low)
                        if m_sz:
                            sized_index.setdefault(m_sz.group(1) + m_sz.group(2), []).append((zf, name))
                    else:
                        m_sz = re.match(r'^(.+)-\d+x\d+(\.[a-z0-9]+)$', rel_low)
                        if m_sz:
                            sized_index.setdefault(m_sz.group(1) + m_sz.group(2), []).append((zf, name))
                    break
    return (index, sized_index), open_zips


def find_image_bytes(rel_path: str, zip_indexes: tuple) -> bytes | None:
    if not rel_path:
        return None
    index, sized_index = zip_indexes
    rel_clean = rel_path.replace('\\', '/').lstrip('/')
    disk_path = os.path.join(UPLOADS_DIR, rel_clean.replace('/', os.sep))
    if os.path.isfile(disk_path):
        with open(disk_path, 'rb') as f:
            return f.read()
    rel_low = rel_clean.lower()
    hit = index.get(rel_low)
    if hit:
        zf, member = hit
        return zf.read(member)
    # Try fallback without -scaled or largest thumbnail variant
    candidates = [rel_low]
    if '-scaled.' in rel_low:
        candidates.append(rel_low.replace('-scaled.', '.'))
    for cand in candidates:
        if cand in index:
            zf, member = index[cand]
            return zf.read(member)
        variants = sized_index.get(cand)
        if variants:
            # Pick largest by filename width or first available
            zf, member = max(variants, key=lambda x: len(x[1]))
            return zf.read(member)
    return None


def convert_to_webp(rel_path: str, data: bytes, dest_root: str) -> str | None:
    if not data:
        return None
    base_no_ext = os.path.splitext(rel_path.replace('\\', '/').lstrip('/'))[0]
    out_rel = base_no_ext + '.webp'
    out_abs = os.path.join(dest_root, out_rel.replace('/', os.sep))
    os.makedirs(os.path.dirname(out_abs), exist_ok=True)
    if os.path.isfile(out_abs):
        return out_rel
    try:
        with Image.open(io.BytesIO(data)) as im:
            if im.mode in ('RGBA', 'LA') or (im.mode == 'P' and 'transparency' in im.info):
                im = im.convert('RGBA')
            else:
                im = im.convert('RGB')
            if im.width > 1600:
                new_h = int(im.height * (1600 / im.width))
                im = im.resize((1600, new_h), Image.Resampling.LANCZOS)
            im.save(out_abs, 'WEBP', quality=82, method=6)
        return out_rel
    except Exception:
        return None


def main():
    os.makedirs(OUT_DATA, exist_ok=True)
    os.makedirs(OUT_MEDIA, exist_ok=True)

    print('Reading SQL dump:', SQL_GZ)
    with gzip.open(SQL_GZ, 'rt', encoding='utf-8', errors='replace') as f:
        raw = f.read()

    posts_rows = parse_sql_values(raw, 'o0pyxc4jeo_posts')
    meta_rows = parse_sql_values(raw, 'o0pyxc4jeo_postmeta')
    terms_rows = parse_sql_values(raw, 'o0pyxc4jeo_terms')
    tax_rows = parse_sql_values(raw, 'o0pyxc4jeo_term_taxonomy')
    rel_rows = parse_sql_values(raw, 'o0pyxc4jeo_term_relationships')

    # Index metadata
    postmeta = {}
    for r in meta_rows:
        if len(r) < 4:
            continue
        pid, k, v = r[1], r[2], r[3]
        if k.startswith('_transient'):
            continue
        postmeta.setdefault(pid, {})[k] = v

    terms_map = {r[0]: {'id': r[0], 'name': r[1], 'slug': r[2]} for r in terms_rows if len(r) >= 3}
    tax_map = {}
    for r in tax_rows:
        if len(r) >= 5:
            ttid, tid, tax, parent = r[0], r[1], r[2], r[4]
            tinfo = terms_map.get(tid, {'name': '', 'slug': ''})
            tax_map[ttid] = {'taxonomy': tax, 'name': tinfo['name'], 'slug': tinfo['slug'], 'parent': parent}

    post_terms = {}
    for r in rel_rows:
        if len(r) >= 2:
            oid, ttid = r[0], r[1]
            if ttid in tax_map:
                t = tax_map[ttid]
                post_terms.setdefault(oid, {}).setdefault(t['taxonomy'], []).append(t['name'])

    # Index attachments by ID and post_parent
    attachments_by_id = {}
    attachments_by_parent = {}
    posts_by_id = {}
    for r in posts_rows:
        if len(r) < 21:
            continue
        pid = r[0]
        ptype = r[20]
        posts_by_id[pid] = r
        if ptype == 'attachment':
            rel_file = postmeta.get(pid, {}).get('_wp_attached_file', '')
            if rel_file:
                attachments_by_id[pid] = rel_file
                attachments_by_parent.setdefault(r[17], []).append((pid, rel_file))

    zip_index, open_zips = build_zip_index()
    media_stats = {'converted': 0, 'missing': 0, 'bytes_webp': 0}

    def resolve_media(att_id: str) -> str | None:
        rel_file = attachments_by_id.get(att_id)
        if not rel_file:
            return None
        b = find_image_bytes(rel_file, zip_index)
        if not b:
            media_stats['missing'] += 1
            return None
        webp_rel = convert_to_webp(rel_file, b, OUT_MEDIA)
        if webp_rel:
            media_stats['converted'] += 1
            media_stats['bytes_webp'] += os.path.getsize(os.path.join(OUT_MEDIA, webp_rel.replace('/', os.sep)))
            return webp_rel
        media_stats['missing'] += 1
        return None

    listings = []
    vendors = []
    blog_posts = []
    legal_pages = []
    legal_slugs = {'termos-de-uso', 'politicas-de-privacidade', 'politica-de-cookies', 'termos-de-adesao', 'cupons', 'contato', 'cadastro-anuncio'}

    for r in posts_rows:
        if len(r) < 21 or r[7] != 'publish':
            continue
        pid, author, dt, _, content, title, excerpt, _, _, _, _, slug, _, _, _, _, _, parent, guid, _, ptype = r[:21]
        pm = postmeta.get(pid, {})
        pt = post_terms.get(pid, {})

        if ptype == 'hp_listing':
            thumb_id = pm.get('_thumbnail_id', '')
            cover_webp = resolve_media(thumb_id) if thumb_id else None
            gallery_ids = [aid for aid, _ in attachments_by_parent.get(pid, []) if aid != thumb_id]
            gallery_webp = [g for g in (resolve_media(aid) for aid in gallery_ids) if g]
            cv = extract_contacts_and_videos(content + '\n' + json.dumps(pm))
            listings.append({
                'legacy_wp_id': int(pid),
                'legacy_vendor_id': int(parent) if parent.isdigit() and int(parent) > 0 else None,
                'title': html.unescape(title),
                'slug': slug,
                'published_at': dt,
                'description_text': clean_html_text(content),
                'description_html': content,
                'excerpt': clean_html_text(excerpt),
                'categories': pt.get('hp_listing_category', []),
                'practice_areas': pt.get('hp_listing_price', []),
                'city': pt.get('hp_listing_availability', []),
                'state': pt.get('hp_listing_shipping', []),
                'country': pt.get('hp_listing_selecione', []),
                'service_mode': pt.get('hp_listing_warranty', []) + pt.get('hp_listing_teste1', []) + pt.get('hp_listing_virtual', []),
                'profession': pt.get('hp_listing_372', []),
                'extra_tags': pt.get('hp_listing_adicionais', []),
                'featured': pm.get('hp_featured') == '1',
                'hourly_rate': pm.get('hp_hourly_rate', ''),
                'cover_image_webp': cover_webp,
                'gallery_webp': gallery_webp,
                'whatsapp_links': cv['whatsapp_links'],
                'instagram_links': cv['instagram_links'],
                'video_urls': cv['video_urls'],
            })

        elif ptype == 'hp_vendor':
            thumb_id = pm.get('_thumbnail_id', '')
            avatar_webp = resolve_media(thumb_id) if thumb_id else None
            cv = extract_contacts_and_videos(content + '\n' + json.dumps(pm))
            vendors.append({
                'legacy_wp_id': int(pid),
                'legacy_user_id': int(author) if author.isdigit() else None,
                'name': html.unescape(title),
                'slug': slug,
                'created_at': dt,
                'bio_text': clean_html_text(content),
                'session_price': pm.get('hp_valor_sessao', ''),
                'verified': pm.get('hp_verified') == '1',
                'avatar_webp': avatar_webp,
                'whatsapp_links': cv['whatsapp_links'],
                'instagram_links': cv['instagram_links'],
            })

        elif ptype == 'post':
            thumb_id = pm.get('_thumbnail_id', '')
            cover_webp = resolve_media(thumb_id) if thumb_id else None
            blog_posts.append({
                'legacy_wp_id': int(pid),
                'title': html.unescape(title),
                'slug': slug,
                'published_at': dt,
                'excerpt': clean_html_text(excerpt),
                'content_text': clean_html_text(content),
                'content_html': content,
                'categories': pt.get('category', []),
                'tags': pt.get('post_tag', []),
                'cover_image_webp': cover_webp,
            })

        elif ptype == 'page' and slug in legal_slugs:
            legal_pages.append({
                'legacy_wp_id': int(pid),
                'title': html.unescape(title),
                'slug': slug,
                'published_at': dt,
                'content_text': clean_html_text(content),
            })

    for z in open_zips:
        z.close()

    for fname, data in [
        ('listings.json', listings),
        ('vendors.json', vendors),
        ('blog_posts.json', blog_posts),
        ('legal_pages.json', legal_pages),
    ]:
        with open(os.path.join(OUT_DATA, fname), 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

    report = {
        'listings_count': len(listings),
        'vendors_count': len(vendors),
        'blog_posts_count': len(blog_posts),
        'legal_pages_count': len(legal_pages),
        'media_webp_converted': media_stats['converted'],
        'media_missing': media_stats['missing'],
        'media_total_mb': round(media_stats['bytes_webp'] / (1024 * 1024), 2),
    }
    with open(os.path.join(OUT_DATA, 'migration_report.json'), 'w', encoding='utf-8') as f:
        json.dump(report, f, ensure_ascii=False, indent=2)

    print('=== MIGRATION EXTRACTION REPORT ===')
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == '__main__':
    main()
