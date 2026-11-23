import assert from "node:assert/strict";
import test from "node:test";

import type { Database } from "../src/db/client.js";
import { AppError } from "../src/http/errors.js";
import type { BibleProvider } from "../src/providers/bible-provider.js";
import { loadEach } from "../src/services/study-service.js";

const row = (reference: string) => ({ id: reference, canonicalReference: reference, book: "Psalms", chapter: 23, verseStart: 1, verseEnd: 6 });

function provider(fail: (reference: string) => Error | null): BibleProvider {
  return {
    bundledTranslations: ["BSB"],
    servesLocally: () => true,
    getPassage: async ({ reference }) => {
      const error = fail(reference);
      if (error) throw error;
      return { verses: [{ number: 1, text: "The LORD is my shepherd." }], cacheAllowed: true, provider: "bundled" } as never;
    },
  };
}

test("a day's other passage that isn't in the reader's translation is left out", async () => {
  const bible = provider((reference) => reference === "Psalm 23:1-6" ? new AppError("INTERNAL", "not in the text", { permanent: true }) : null);
  const loaded = await loadEach({} as Database, bible, [row("Psalm 23:1-6"), row("Romans 1:20")], "BSB");
  assert.deepEqual(loaded.map((passage) => passage.reference), ["Romans 1:20"]);
});

test("a day's other passage that can't be fetched just now fails the day, never dropped unseen", async () => {
  const bible = provider(() => new AppError("INTERNAL", "gateway timed out"));
  await assert.rejects(loadEach({} as Database, bible, [row("Psalm 23:1-6")], "BSB"), /gateway timed out/);
});
