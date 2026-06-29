// ============================================================================
// VALIDATION SCHEMAS - Data Integrity for Local-First Articles
// ============================================================================
//
// This file contains Zod validation schemas to ensure your article data is properly
// structured when saving to local storage. Even in a local-first app, you need
// validation to prevent corrupted data and ensure consistent content structure.
//
// Key Points:
// - Validates each content block type (paragraph, heading, image, etc.)
// - Ensures articles have required fields (title, content)
// - Prevents invalid data from being saved locally
// - Works with AsyncStorage, SQLite, or any local storage
//
// ============================================================================

import { z } from "zod";
import type { TContentBlock } from "./articles";

const ParagraphBlock = z.object({
  type: z.literal("paragraph"),
  text: z.string(),
});

const QuoteBlock = z.object({
  type: z.literal("quote"),
  text: z.string(),
  author: z.string(),
});

const CodeBlock = z.object({
  type: z.literal("code"),
  language: z.string(),
  code: z.string(),
});

const HeadingBlock = z.object({
  type: z.literal("heading"),
  text: z.string(),
  level: z.number().min(1).max(6),
});

const ImageBlock = z.object({
  type: z.literal("image"),
  url: z.string().url(),
  altText: z.string().optional(),
});

const ListBlock = z.object({
  type: z.literal("list"),
  style: z.union([z.literal("ordered"), z.literal("unordered")]),
  items: z.array(z.object({ text: z.string() })),
});

// Keep rich text flexible to avoid type complexity
const jsonSchema = z.any();

const RichTextBlock = z.object({
  type: z.literal("rich_text"),
  text: jsonSchema,
});

// Union of all possible content blocks
export const ContentBlockSchema = z.discriminatedUnion("type", [
  ParagraphBlock,
  ImageBlock,
  ListBlock,
  HeadingBlock,
  QuoteBlock,
  CodeBlock,
  RichTextBlock,
]);

export const createArticleSchema = z.object({
  title: z.string().min(1, "Title is required"),
  authorName: z.string().nullable(),
  attestationAuthorName: z.string().nullable().optional(),
  attestationText: z.string().nullable().optional(),
  attestationAuthorProfession: z.string().nullable().optional(),
  attestationAuthorImageUrl: z.string().nullable().optional(),
  attestationAuthorUrl: z.string().nullable().optional(),
  heroImageUrl: z.string().nullable().optional(),
  blurb: z.string().nullable(),
  content: z.array(ContentBlockSchema),
  tags: z.array(z.string()).optional().nullable(),
  tagIds: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .optional()
    .nullable(),
  published: z.boolean(),
});

// Simplified schema for local storage (removes some optional fields)
export const localArticleSchema = z.object({
  id: z.string(),
  title: z.string().min(1, "Title is required"),
  authorName: z.string().optional(),
  authorBio: z.string().optional(),
  heroImageUrl: z.string().optional(),
  blurb: z.string().optional(),
  content: z.array(ContentBlockSchema),
  tags: z.array(z.string()).optional(),
  published: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// Validation helper functions
export const validateArticle = (article: any) => {
  return localArticleSchema.safeParse(article);
};

export const validateContentBlock = (block: any) => {
  return ContentBlockSchema.safeParse(block);
};

export const validateArticleContent = (content: any[]) => {
  return z.array(ContentBlockSchema).safeParse(content);
};

// ============================================================================
// END OF VALIDATION SCHEMAS
// ============================================================================
