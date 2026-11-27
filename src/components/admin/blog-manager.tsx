'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Edit3, ExternalLink, Trash2, Upload } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { BlogPost } from '@/types/database';

export function BlogManager({ posts }: { posts: BlogPost[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [status, setStatus] = useState<'draft' | 'published'>('draft');

  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setCategory('');
    setTagsText('');
    setExcerpt('');
    setCoverImageUrl('');
    setSeoTitle('');
    setSeoDescription('');
    setContentMarkdown('');
    setStatus('draft');
    setMessage(null);
  }

  function startEdit(post: BlogPost) {
    setEditingId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setCategory(post.category ?? '');
    setTagsText((post.tags ?? []).join(', '));
    setExcerpt(post.excerpt ?? '');
    setCoverImageUrl(post.cover_image_url ?? '');
    setSeoTitle(post.seo_title ?? '');
    setSeoDescription(post.seo_description ?? '');
    setContentMarkdown(post.content_markdown);
    setStatus(post.status);
    setMessage(null);
  }

  async function handleUploadCover(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    setMessage(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/blog/upload', { method: 'POST', body: fd });
      const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !json.ok || !json.url) {
        setMessage(json.error ?? 'Erro ao subir imagem.');
        return;
      }
      setCoverImageUrl(json.url);
      setMessage('Imagem enviada para o bucket blog-media.');
    } catch {
      setMessage('Erro no upload.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const endpoint = editingId ? `/api/admin/blog/${editingId}` : '/api/admin/blog';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug: slug || undefined,
          category: category || null,
          tags,
          excerpt: excerpt || null,
          cover_image_url: coverImageUrl || null,
          seo_title: seoTitle || null,
          seo_description: seoDescription || null,
          content_markdown: contentMarkdown,
          status,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setMessage(json.error ?? 'Erro ao salvar artigo.');
        return;
      }
      resetForm();
      setMessage('Artigo salvo com sucesso.');
      router.refresh();
    } catch {
      setMessage('Erro de conexão.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(post: BlogPost) {
    if (!window.confirm(`Excluir o artigo "${post.title}"?`)) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/blog/${post.id}`, { method: 'DELETE' });
      if (res.ok) {
        if (editingId === post.id) resetForm();
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="space-y-3 lg:col-span-4">
        {posts.map((post) => (
          <Card key={post.id}>
            <CardContent className="space-y-2 pt-4">
              <div className="flex items-center justify-between gap-2">
                <Badge variant={post.status === 'published' ? 'success' : 'neutral'}>
                  {post.status === 'published' ? 'Publicado' : 'Rascunho'}
                </Badge>
                {post.category && (
                  <span className="text-[11px] font-medium text-brand-accent">
                    {post.category}
                  </span>
                )}
              </div>
              <p className="font-serif text-base font-semibold text-ink-strong">{post.title}</p>
              <div className="flex items-center gap-1.5 pt-1">
                <Button size="sm" variant="outline" onClick={() => startEdit(post)}>
                  <Edit3 className="h-3.5 w-3.5" />
                  Editar
                </Button>
                {post.status === 'published' && (
                  <Link
                    href={`/blog/${post.slug}`}
                    target="_blank"
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-hairline px-2.5 text-xs text-ink-strong hover:bg-subtle"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(post)}
                  className="ml-auto text-status-danger hover:bg-status-danger/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="lg:col-span-8">
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-ink-strong">
            {editingId ? 'Editar Artigo' : 'Novo Artigo'}
          </h2>
          {editingId && (
            <Button size="sm" variant="ghost" onClick={resetForm}>
              Cancelar edição
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Título *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Slug (opcional)
                </label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="auto-gerado-do-titulo"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Categoria</label>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Ex.: Saúde & Terapias"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  Tags (vírgula)
                </label>
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="ansiedade, autoconhecimento"
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                >
                  <option value="draft">Rascunho</option>
                  <option value="published">Publicado</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Imagem de capa (URL ou upload)
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  value={coverImageUrl}
                  onChange={(e) => setCoverImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-10 min-w-0 flex-1 rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
                <label className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-3 text-xs font-medium text-ink-strong hover:bg-subtle cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Enviando...' : 'Upload WebP/JPG'}
                  <input
                    type="file"
                    accept="image/webp,image/jpeg,image/png,image/avif"
                    className="hidden"
                    onChange={(e) => handleUploadCover(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">Resumo</label>
              <textarea
                rows={2}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-surface p-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Conteúdo (Markdown) *
              </label>
              <textarea
                required
                rows={10}
                value={contentMarkdown}
                onChange={(e) => setContentMarkdown(e.target.value)}
                className="w-full rounded-xl border border-hairline bg-surface p-3 font-mono text-xs leading-relaxed"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">SEO Title</label>
                <input
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-muted">
                  SEO Description
                </label>
                <input
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm"
                />
              </div>
            </div>

            {message && <p className="text-xs font-medium text-brand-primary">{message}</p>}

            <Button type="submit" disabled={busy || uploading}>
              {busy ? 'Salvando...' : editingId ? 'Salvar artigo' : 'Criar artigo'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
