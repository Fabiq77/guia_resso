import { BlogManager } from '@/components/admin/blog-manager';
import { getAdminBlogPostsData } from '@/lib/admin/queries';

export const dynamic = 'force-dynamic';

export default async function AdminBlogPage() {
  const posts = await getAdminBlogPostsData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
          Editorial &amp; Blog
        </h1>
        <p className="text-sm text-ink-muted">
          Crie, edite e publique artigos em Markdown com capa no Storage e metadados de SEO.
        </p>
      </div>

      <BlogManager posts={posts} />
    </div>
  );
}
