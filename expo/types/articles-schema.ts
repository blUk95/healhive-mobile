/**
 * Production-Ready Articles Schema
 * 
 * This schema is used across:
 * - Cloudflare Workers (content validation)
 * - React Native app (validation & types)
 * - HTML Editor (validation)
 * 
 * Zod provides runtime validation + TypeScript types
 */

import { z } from 'zod';

// ============================================================================
// Content Block Schemas
// ============================================================================

export const ImageBlockSchema = z.object({
  type: z.literal('image'),
  url: z.string().url('Must be a valid URL'),
  alt: z.string().min(2, 'Alt text must be at least 2 characters'),
  caption: z.string().optional(),
});

export const ParagraphBlockSchema = z.object({
  type: z.literal('paragraph'),
  text: z.string().min(1, 'Paragraph cannot be empty'),
});

export const HeadingBlockSchema = z.object({
  type: z.literal('heading'),
  text: z.string().min(1, 'Heading cannot be empty'),
  level: z.enum(['h1', 'h2', 'h3']).default('h2'),
});

export const QuoteBlockSchema = z.object({
  type: z.literal('quote'),
  text: z.string().min(1, 'Quote cannot be empty'),
  author: z.string().optional(),
});

export const ListBlockSchema = z.object({
  type: z.literal('list'),
  items: z.array(z.object({ text: z.string() })).min(1, 'List must have at least one item'),
  style: z.enum(['ordered', 'unordered']).default('unordered'),
});

export const CodeBlockSchema = z.object({
  type: z.literal('code'),
  code: z.string().min(1, 'Code cannot be empty'),
  language: z.string().default('javascript'),
});

export const RichTextBlockSchema = z.object({
  type: z.literal('rich-text'),
  text: z.string().min(1, 'Rich text cannot be empty'),
});

// Union of all content block types
export const ContentBlockSchema = z.discriminatedUnion('type', [
  ImageBlockSchema,
  ParagraphBlockSchema,
  HeadingBlockSchema,
  QuoteBlockSchema,
  ListBlockSchema,
  CodeBlockSchema,
  RichTextBlockSchema,
]);

// ============================================================================
// Article Schema
// ============================================================================

export const ArticleSchema = z.object({
  // Identity
  id: z.string().min(1, 'ID is required'),
  numericId: z.string().optional(), // Unique numeric ID for published articles (for targeting)

  // Content
  title: z.string().min(3, 'Title must be at least 3 characters').max(200, 'Title too long'),
  summary: z.string().max(500, 'Summary too long').optional().default(''),

  // Author
  authorName: z.string().min(2, 'Author name must be at least 2 characters'),
  authorImageUrl: z.string().url('Must be a valid URL'),
  authorBio: z.string().optional(),
  authorLink: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().url('Must be a valid URL').optional()
  ),

  // Publishing
  published: z.boolean(),
  publishedAt: z.string().datetime('Must be ISO8601 datetime'),
  updatedAt: z.string().datetime('Must be ISO8601 datetime'),

  // Metadata
  tags: z.array(z.string()).default([]),
  category: z.enum(['early-recovery', 'nutrition', 'mindset']).optional(),
  section: z.string().min(2, 'Section must be at least 2 characters').max(100, 'Section too long'),

  // Hero image
  heroImageUrl: z.string().url('Must be a valid URL'),
  imageUrl: z.string().url('Must be a valid URL').optional(), // Legacy field for backward compatibility
  
  // Hero image positioning (optional)
  heroImagePosition: z.object({
    x: z.number().min(-100).max(100).default(0), // Horizontal offset percentage (-100 to 100)
    y: z.number().min(-100).max(100).default(0), // Vertical offset percentage (-100 to 100)
    scale: z.number().min(0.5).max(3).default(1), // Scale factor (0.5x to 3x)
  }).optional(),

  // Content blocks
  content: z.array(ContentBlockSchema).min(1, 'Article must have at least one content block'),

  // Schema version for migrations
  schemaVersion: z.number().int().min(1).default(1),
});

// ============================================================================
// Articles File Schema (for R2 storage)
// ============================================================================

export const ArticlesFileSchema = z.object({
  articles: z.array(ArticleSchema),
  schemaVersion: z.number().int().min(1),
  checksum: z.string().optional(),
  updatedAt: z.string().datetime().optional(),
});

// ============================================================================
// TypeScript Types (inferred from Zod schemas)
// ============================================================================

export type ImageBlock = z.infer<typeof ImageBlockSchema>;
export type ParagraphBlock = z.infer<typeof ParagraphBlockSchema>;
export type HeadingBlock = z.infer<typeof HeadingBlockSchema>;
export type QuoteBlock = z.infer<typeof QuoteBlockSchema>;
export type ListBlock = z.infer<typeof ListBlockSchema>;
export type CodeBlock = z.infer<typeof CodeBlockSchema>;
export type RichTextBlock = z.infer<typeof RichTextBlockSchema>;
export type ContentBlock = z.infer<typeof ContentBlockSchema>;

export type Article = z.infer<typeof ArticleSchema>;
export type ArticlesFile = z.infer<typeof ArticlesFileSchema>;

// ============================================================================
// Validation Helpers
// ============================================================================

export function validateArticle(data: unknown): { success: true; data: Article } | { success: false; error: string } {
  const result = ArticleSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error.issues.map(e => `${e.path.join('.')}: ${e.message}`).join('; ') };
}

export function validateArticlesFile(data: unknown): { success: true; data: ArticlesFile } | { success: false; error: string } {
  const result = ArticlesFileSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error.issues.map(e => `${e.path.join('.')}: ${e.message}`).join('; ') };
}

// ============================================================================
// Migration Helpers
// ============================================================================

/**
 * Migrates legacy article format to new schema
 * Handles missing fields and normalizes structure
 */
export function migrateLegacyArticle(legacyArticle: any): Article | null {
  try {

    // Migrate content blocks
    const content = legacyArticle.content?.map((block: any) => {
      // Normalize heading level
      if (block.type === 'heading') {
        const level = block.level === 1 ? 'h1' : block.level === 3 ? 'h3' : 'h2';
        return { ...block, level };
      }
      // Normalize altText -> alt
      if (block.type === 'image' && block.altText) {
        const { altText, ...rest } = block;
        return { ...rest, alt: altText };
      }
      return block;
    });

    const migratedArticle = {
      id: legacyArticle.id || Date.now().toString(),
      title: legacyArticle.title || 'Untitled',
      summary: legacyArticle.blurb || legacyArticle.title || 'No summary',
      authorName: legacyArticle.authorName || 'Anonymous',
      authorImageUrl: legacyArticle.authorImageUrl || 'https://via.placeholder.com/150',
      authorBio: legacyArticle.authorBio,
      authorLink: legacyArticle.authorLink,
      published: legacyArticle.published ?? false,
      publishedAt: legacyArticle.publishedAt || legacyArticle.createdAt || new Date().toISOString(),
      updatedAt: legacyArticle.updatedAt || new Date().toISOString(),
      tags: legacyArticle.tags || [],
      category: legacyArticle.category,
      section: legacyArticle.section || 'Trending Now',
      heroImageUrl: legacyArticle.imageUrl || legacyArticle.heroImageUrl || 'https://via.placeholder.com/800x400',
      heroImagePosition: legacyArticle.heroImagePosition, // Preserve existing positioning if any
      content: content || [],
      schemaVersion: 1,
    };

    const validation = validateArticle(migratedArticle);
    return validation.success ? validation.data : null;
  } catch (error) {
    console.error('Migration error:', error);
    return null;
  }
}

/**
 * Calculate SHA-256 checksum for articles file
 */
export async function calculateChecksum(articlesFile: ArticlesFile): Promise<string> {
  const content = JSON.stringify(articlesFile, null, 0);
  
  // For Node.js/Cloudflare Workers
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  
  // Fallback for environments without crypto.subtle
  return 'no-checksum-' + Date.now();
}

