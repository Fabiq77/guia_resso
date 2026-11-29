'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { Profile } from '@/types/database';

export function ProfileEditor({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [instagramUrl, setInstagramUrl] = useState(profile.instagram_url ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(profile.website_url ?? '');
  const [sessionPrice, setSessionPrice] = useState(profile.session_price ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleAvatarUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/painel/avatar', { method: 'POST', body: fd });
      const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !json.ok || !json.url) {
        setFeedback(json.error ?? 'Erro ao atualizar avatar.');
        return;
      }
      setAvatarUrl(json.url);
      setFeedback('Foto de perfil atualizada.');
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/painel/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName,
          bio,
          whatsapp,
          phone,
          instagram_url: instagramUrl,
          website_url: websiteUrl,
          session_price: sessionPrice,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setFeedback(json.error ?? 'Erro ao salvar perfil.');
        return;
      }
      setFeedback('Perfil atualizado com sucesso.');
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-6 pt-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative h-20 w-20 overflow-hidden rounded-2xl border border-hairline bg-subtle">
            {avatarUrl ? (
              <Image src={avatarUrl} alt={fullName} fill sizes="80px" className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center font-serif text-2xl text-brand-primary">
                {fullName.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>
          <label className="inline-flex h-10 items-center gap-2 rounded-xl border border-hairline bg-canvas px-4 text-xs font-semibold text-ink-strong hover:bg-subtle cursor-pointer">
            <Upload className="h-3.5 w-3.5 text-brand-primary" />
            {uploading ? 'Enviando...' : 'Alterar foto do perfil (máx. 2 MB)'}
            <input
              type="file"
              accept="image/webp,image/jpeg,image/png,image/avif"
              className="hidden"
              disabled={uploading}
              onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
            />
          </label>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Nome completo / Profissional *
            </label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              Mini-bio de autoridade (exibida no bloco Profissional Responsável do mini-site)
            </label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-hairline p-3 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">WhatsApp</label>
              <input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Telefone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Valor padrão da sessão
              </label>
              <input
                value={sessionPrice}
                onChange={(e) => setSessionPrice(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Instagram</label>
              <input
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                placeholder="https://instagram.com/..."
                className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Site</label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://..."
                className="h-10 w-full rounded-xl border border-hairline px-3 text-sm"
              />
            </div>
          </div>

          {feedback && <p className="text-xs font-medium text-brand-primary">{feedback}</p>}

          <Button type="submit" disabled={saving || uploading}>
            {saving ? 'Salvando...' : 'Salvar Perfil'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
