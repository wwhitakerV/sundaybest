import { z } from "zod";

import { apiIdSchema, isoDateSchema, isoDateTimeSchema } from "./common.js";

export const sermonSummarySchema = z.object({
  id: apiIdSchema,
  platform: z.literal("youtube"),
  externalId: z.string().min(1).max(128),
  canonicalUrl: z.url(),
  /** The sermon's own title once found, else its video's title as it is. */
  title: z.string().min(1).max(300),
  /** The series the sermon is from, and which part, in the video title's own words; null when it names none or isn't titled yet. */
  series: z.string().min(1).max(200).nullable(),
  part: z.string().min(1).max(60).nullable(),
  church: z.string().max(200).nullable(),
  thumbnailUrl: z.url().nullable(),
  thumbnailColors: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)).max(6),
  durationSeconds: z.number().int().nonnegative().nullable(),
  publishedOn: isoDateSchema.nullable(),
  transcriptStatus: z.enum(["available", "autoCaptions", "processing", "unavailable"]),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

export const resolveSermonRequestSchema = z
  .object({
    url: z.url(),
  })
  .strict();

export const resolveSermonResponseSchema = z.object({ sermon: sermonSummarySchema });

export const searchSermonsQuerySchema = z
  .object({
    q: z.string().trim().min(2).max(120),
    limit: z.coerce.number().int().min(1).max(20).default(10),
  })
  .strict();

export const searchSermonsResponseSchema = z.object({
  sermons: z.array(sermonSummarySchema),
});

/** The most sermons New Plan's gallery is sent at once: past this, it needs paging. */
export const GALLERY_LIMIT = 500;
/** The most trending terms New Plan shows, and the longest one kept. */
export const TRENDING_LIMIT = 6;
export const TRENDING_TERM_MAX = 40;
/** The most built sermons New Plan's Popular shelf is sent. */
export const POPULAR_LIMIT = 12;

/**
 * New Plan's landing (ADR 0061): what several people are searching, the
 * gallery of every sermon it can offer (newest first), and the ids of the
 * most built among them.
 */
export const discoverSermonsResponseSchema = z.object({
  trending: z.array(z.string().min(1).max(TRENDING_TERM_MAX)).max(TRENDING_LIMIT),
  popular: z.array(apiIdSchema).max(POPULAR_LIMIT),
  sermons: z.array(sermonSummarySchema).max(GALLERY_LIMIT),
});

export type ApiSermonSummary = z.infer<typeof sermonSummarySchema>;
export type ResolveSermonRequest = z.infer<typeof resolveSermonRequestSchema>;
export type SearchSermonsQuery = z.infer<typeof searchSermonsQuerySchema>;
