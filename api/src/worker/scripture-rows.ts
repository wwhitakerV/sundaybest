import { eq } from "drizzle-orm";

import type { Database } from "../db/client.js";
import { scriptureReferences } from "../db/schema.js";
import { AppError } from "../http/errors.js";
import type { ScriptureRange } from "../generation/scripture.js";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** A passage's shared `scripture_references` row — found by its canonical reference, or made — and its id. */
export async function scriptureReferenceId(tx: Transaction, passage: ScriptureRange & { reference: string }): Promise<string> {
  const find = () => tx.select().from(scriptureReferences).where(eq(scriptureReferences.canonicalReference, passage.reference)).limit(1);
  let refs = await find();
  if (!refs[0]) {
    const created = await tx
      .insert(scriptureReferences)
      .values({
        book: passage.book,
        chapter: passage.chapter,
        verseStart: passage.verseStart,
        verseEnd: passage.verseEnd,
        canonicalReference: passage.reference,
      })
      .onConflictDoNothing()
      .returning();
    refs = created.length ? created : await find();
  }
  if (!refs[0]) throw new AppError("INTERNAL", "Could not persist Scripture reference");
  return refs[0].id;
}
