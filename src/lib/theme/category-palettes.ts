import type { CSSProperties } from 'react';
import type { Category, CategoryThemePalette } from '@/types/database';

export const CATEGORY_PALETTE_PRESETS: Record<string, CategoryThemePalette> = {
  'saude-e-terapias': {
    hero_bg: '#0F3D3E',
    accent: '#C58B3A',
    soft_bg: '#EEF5F4',
    border_tint: '#CBE0DD',
  },
  'clinicas-e-veterinaria': {
    hero_bg: '#173B5E',
    accent: '#2B7A78',
    soft_bg: '#EDF4F8',
    border_tint: '#C9DCE8',
  },
  'advocacia-e-juridico': {
    hero_bg: '#1B2A41',
    accent: '#B68A45',
    soft_bg: '#EFF2F7',
    border_tint: '#CED6E3',
  },
  'imoveis-e-imobiliarias': {
    hero_bg: '#5E2B1F',
    accent: '#C58B3A',
    soft_bg: '#F8F1ED',
    border_tint: '#E6D2C7',
  },
  'beleza-e-estetica': {
    hero_bg: '#5C2434',
    accent: '#C4836A',
    soft_bg: '#F9F0F2',
    border_tint: '#E8CDD5',
  },
  'educacao-e-mentoria': {
    hero_bg: '#1E3A5F',
    accent: '#C88424',
    soft_bg: '#EEF3F9',
    border_tint: '#CBD8EA',
  },
  'comercio-e-moda': {
    hero_bg: '#254132',
    accent: '#C4763C',
    soft_bg: '#EFF4F1',
    border_tint: '#CCDCD2',
  },
  'servicos-e-consultoria': {
    hero_bg: '#24323F',
    accent: '#C58B3A',
    soft_bg: '#EFF3F6',
    border_tint: '#CED7E0',
  },
};

export const DEFAULT_CATEGORY_PALETTE: CategoryThemePalette = {
  hero_bg: '#0F3D3E',
  accent: '#C58B3A',
  soft_bg: '#EEF5F4',
  border_tint: '#CBE0DD',
};

export function resolveCategoryPalette(
  category?: Pick<Category, 'slug' | 'theme_palette'> | null
): CategoryThemePalette & { cssVars: CSSProperties } {
  const preset =
    (category?.slug ? CATEGORY_PALETTE_PRESETS[category.slug] : undefined) ??
    DEFAULT_CATEGORY_PALETTE;
  const custom = category?.theme_palette ?? {};

  const hero_bg = custom.hero_bg || preset.hero_bg;
  const accent = custom.accent || preset.accent;
  const soft_bg = custom.soft_bg || preset.soft_bg;
  const border_tint = custom.border_tint || preset.border_tint;

  const cssVars = {
    '--cat-hero': hero_bg,
    '--cat-accent': accent,
    '--cat-soft': soft_bg,
    '--cat-border': border_tint,
  } as CSSProperties;

  return { hero_bg, accent, soft_bg, border_tint, cssVars };
}
