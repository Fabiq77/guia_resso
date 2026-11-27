import { Search } from 'lucide-react';
import type { Category } from '@/types/database';

interface SearchBarProps {
  categories: Pick<Category, 'slug' | 'name'>[];
  initialQuery?: string;
  initialCategory?: string;
  initialCity?: string;
  initialMode?: string;
  compact?: boolean;
}

export function SearchBar({
  categories,
  initialQuery = '',
  initialCategory = '',
  initialCity = '',
  initialMode = '',
  compact = false,
}: SearchBarProps) {
  return (
    <form
      action="/ache-aqui"
      method="GET"
      className={`grid gap-2.5 rounded-2xl border border-hairline bg-surface p-3 shadow-sm ${
        compact ? 'md:grid-cols-12' : 'md:grid-cols-12 md:p-3.5'
      }`}
    >
      <div className="relative md:col-span-4">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
        <input
          type="text"
          name="q"
          defaultValue={initialQuery}
          placeholder="O que você precisa resolver hoje?"
          aria-label="Buscar por especialidade, dor ou profissional"
          className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 pl-10 pr-3 text-sm text-ink-strong placeholder:text-ink-muted focus:border-brand-primary focus:bg-surface focus:outline-none"
        />
      </div>

      <div className="md:col-span-3">
        <select
          name="categoria"
          defaultValue={initialCategory}
          aria-label="Categoria"
          className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
        >
          <option value="">Todas as categorias</option>
          {categories.map((cat) => (
            <option key={cat.slug} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="md:col-span-2">
        <input
          type="text"
          name="cidade"
          defaultValue={initialCity}
          placeholder="Cidade ou Estado"
          aria-label="Cidade ou Estado"
          className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3 text-sm text-ink-strong placeholder:text-ink-muted focus:border-brand-primary focus:bg-surface focus:outline-none"
        />
      </div>

      <div className="md:col-span-2">
        <select
          name="modalidade"
          defaultValue={initialMode}
          aria-label="Modalidade de atendimento"
          className="h-11 w-full rounded-xl border border-hairline bg-canvas/50 px-3 text-sm text-ink-strong focus:border-brand-primary focus:bg-surface focus:outline-none"
        >
          <option value="">Presencial ou Online</option>
          <option value="online">Online</option>
          <option value="presencial">Presencial</option>
          <option value="worldwide">Mundial</option>
        </select>
      </div>

      <div className="md:col-span-1">
        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-primary-hover cursor-pointer"
        >
          Buscar
        </button>
      </div>
    </form>
  );
}
