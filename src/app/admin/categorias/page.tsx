import { CategoriesManager } from '@/components/admin/categories-manager';
import { getAdminCategoriesData } from '@/lib/admin/queries';

export const dynamic = 'force-dynamic';

export default async function AdminCategoriasPage() {
  const categories = await getAdminCategoriesData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink-strong sm:text-3xl">
          Categorias &amp; Campos Dinâmicos
        </h1>
        <p className="text-sm text-ink-muted">
          Crie ou edite categorias, textos de SEO e defina os campos específicos (JSONB) exibidos no editor do anunciante e no mini-site.
        </p>
      </div>

      <CategoriesManager categories={categories} />
    </div>
  );
}
