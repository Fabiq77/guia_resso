import { z } from 'zod';

export const minisiteTemplateEnum = z.enum([
  'spotlight_mosaic',
  'editorial_authority',
  'vitrine_showcase',
]);

export const entitlementsSchema = z.object({
  max_photos: z.number().int().min(1).max(50),
  allow_video: z.boolean(),
  max_videos: z.number().int().min(0).max(20),
  allow_coupons: z.boolean(),
  max_coupons: z.number().int().min(0).max(20),
  allow_reviews: z.boolean(),
  verified_badge: z.enum(['standard', 'verified', 'premium']),
  search_boost: z.number().int().min(0).max(200),
  allow_ads: z.boolean(),
  analytics_level: z.enum(['basic', 'full']),
  allow_booking: z.boolean().default(false),
  allowed_templates: z.array(minisiteTemplateEnum).min(1).default(['spotlight_mosaic']),
});

export const entitlementOverridesSchema = entitlementsSchema.partial();

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, 'Informe uma cor hexadecimal válida (#RRGGBB)');

export const categoryThemePaletteSchema = z
  .object({
    hero_bg: hexColorSchema.optional(),
    accent: hexColorSchema.optional(),
    soft_bg: hexColorSchema.optional(),
    border_tint: hexColorSchema.optional(),
  })
  .optional()
  .default({});
