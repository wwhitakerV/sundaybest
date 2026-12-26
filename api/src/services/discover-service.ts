import { createHmac } from "node:crypto";

import { and, count, countDistinct, desc, eq, gte, inArray, isNotNull, lt, max, ne, notExists, sql } from "drizzle-orm";

import {
  GALLERY_LIMIT,
  POPULAR_LIMIT,
  TRENDING_LIMIT,
  TRENDING_TERM_MAX,
  sermonSummarySchema,
} from "../contracts/sermons.js";
import type { Database } from "../db/client.js";
import { planGenerations, sermonSearchTerms, sermonSources } from "../db/schema.js";
import { toSermon } from "./sermon-service.js";

/** Every opening of New Plan asks: it's answered from memory for this long. */
const FRESH_MS = 10 * 60 * 1000;
/**
 * How many different people must search a term in a week before it trends:
 * never one person's typing shown to everyone.
 */
const ENOUGH_PEOPLE = 3;
/** A term's length, for it to be kept at all. */
const TERM = { min: 3, max: TRENDING_TERM_MAX };

type Discovery = { trending: string[]; popular: string[]; sermons: ReturnType<typeof toSermon>[] };

/** Lower-cased, its spaces collapsed: one term however it was typed. */
function normalise(query: string): string {
  return query.toLowerCase().replace(/\s+/g, " ").trim();
}

/** Where `term` stands as whole words in `text` (both already normalised), or -1. The app's For you matches the same way (`plan-creation/logic/for-you.ts`). */
function wholeWordsIndex(term: string, text: string): number {
  let at = text.indexOf(term);
  while (at >= 0) {
    const before = text[at - 1];
    const after = text[at + term.length];
    if (!(before && /[\p{L}\p{N}]/u.test(before)) && !(after && /[\p{L}\p{N}]/u.test(after))) return at;
    at = text.indexOf(term, at + 1);
  }
  return -1;
}

/**
 * The term as a vetted sermon names it, in whole words — its church first —
 * or null when none does: only a pastor, a church or a title's words can
 * trend, never what someone happened to type.
 */
function namedBy(term: string, sermons: readonly { title: string; churchOrChannel: string | null }[]): string | null {
  for (const sermon of sermons) {
    for (const text of [sermon.churchOrChannel, sermon.title]) {
      if (!text) continue;
      const spaced = text.replace(/\s+/g, " ");
      const at = wholeWordsIndex(term, spaced.toLowerCase());
      if (at >= 0) return spaced.slice(at, at + term.length);
    }
  }
  return null;
}

/**
 * New Plan's landing (ADR 0061): the terms several people searched this week,
 * the gallery of every sermon it can offer, and the most built of those. Only
 * sermons judged Christian, with art to show and a transcript that can be had,
 * that no build was ever refused for; and never who searched.
 */
export function createDiscoverService(db: Database, secret: string) {
  // The landing being worked out or kept: one at a time, however many ask at once.
  let kept: { at: number; discovery: Promise<Discovery> } | null = null;
  // Who searched can't be worked back from the database alone (ADR 0061).
  const visitorKey = createHmac("sha256", secret).update("sundaybest-search-visitor").digest();

  /** A sermon New Plan can offer: judged Christian, with art, buildable, never refused. */
  const offered = and(
    eq(sermonSources.faithVerdict, "christian"),
    isNotNull(sermonSources.thumbnailUrl),
    ne(sermonSources.transcriptStatus, "unavailable"),
    notExists(
      db.select({ one: sql`1` }).from(planGenerations).where(and(
        eq(planGenerations.sermonId, sermonSources.id),
        isNotNull(planGenerations.refusedFor),
      )),
    ),
  );

  /**
   * Every sermon on offer, newest first. One the app couldn't read (a church
   * name past its limit, say) is left out, never the whole gallery.
   */
  async function gallery() {
    const rows = await db.select().from(sermonSources).where(offered)
      .orderBy(desc(sermonSources.createdAt), desc(sermonSources.id)).limit(GALLERY_LIMIT);
    return rows.map(toSermon).filter((sermon) => sermonSummarySchema.safeParse(sermon).success);
  }

  /** The sermons on offer most built into finished plans, then the newest. */
  async function popular() {
    const plans = count(planGenerations.id);
    const rows = await db
      .select({ id: sermonSources.id })
      .from(planGenerations)
      .innerJoin(sermonSources, eq(sermonSources.id, planGenerations.sermonId))
      .where(and(eq(planGenerations.status, "completed"), offered))
      .groupBy(sermonSources.id)
      .orderBy(desc(plans), desc(sermonSources.createdAt), desc(sermonSources.id))
      .limit(POPULAR_LIMIT);
    return rows.map((row) => row.id);
  }

  async function trending() {
    const people = countDistinct(sermonSearchTerms.visitor);
    const rows = await db
      .select({ label: max(sermonSearchTerms.label), people })
      .from(sermonSearchTerms)
      .where(gte(sermonSearchTerms.day, sql`current_date - 6`))
      .groupBy(sermonSearchTerms.term)
      .having(gte(people, ENOUGH_PEOPLE))
      .orderBy(desc(people))
      .limit(TRENDING_LIMIT);
    return rows.flatMap((row) => (row.label ? [row.label] : []));
  }

  return {
    discover(): Promise<Discovery> {
      if (kept && Date.now() - kept.at < FRESH_MS) return kept.discovery;
      const discovery = (async () => {
        await db.delete(sermonSearchTerms).where(lt(sermonSearchTerms.day, sql`current_date - 14`));
        const [terms, ids, sermons] = await Promise.all([trending(), popular(), gallery()]);
        return { trending: terms, popular: ids, sermons };
      })();
      const entry = { at: Date.now(), discovery };
      kept = entry;
      // A landing that couldn't be worked out isn't kept: the next ask tries again.
      discovery.catch(() => {
        if (kept === entry) kept = null;
      });
      return discovery;
    },

    /**
     * Notes a search for trending, when a sermon in its results that's judged
     * Christian and built into a finished plan names it. Searches past two
     * weeks are forgotten as discover refreshes.
     */
    async recordSearch(userId: string, query: string, results: readonly { id: string }[]) {
      const term = normalise(query);
      if (term.length < TERM.min || term.length > TERM.max || results.length === 0) return;
      const vetted = await db
        .selectDistinct({ title: sermonSources.title, churchOrChannel: sermonSources.churchOrChannel })
        .from(sermonSources)
        .innerJoin(planGenerations, eq(planGenerations.sermonId, sermonSources.id))
        .where(and(
          inArray(sermonSources.id, results.map((sermon) => sermon.id)),
          eq(sermonSources.faithVerdict, "christian"),
          eq(planGenerations.status, "completed"),
        ));
      const label = namedBy(term, vetted);
      if (!label) return;
      const visitor = createHmac("sha256", visitorKey).update(`${userId}:${term}`).digest("hex");
      await db.insert(sermonSearchTerms).values({ term, visitor, label })
        .onConflictDoUpdate({ target: [sermonSearchTerms.term, sermonSearchTerms.day, sermonSearchTerms.visitor], set: { label } });
    },
  };
}
