import { and, eq } from "drizzle-orm";

import type { Database } from "../db/client.js";
import { sermonVoiceProfiles } from "../db/schema.js";
import type { VoiceStore } from "../generation/pipeline.js";
import { PROMPT_VERSION } from "../generation/prompts/version.js";

/**
 * Keeps a sermon's voice profile in `sermon_voice_profiles` under the current
 * prompt, so every plan of the sermon is written in the same voice. The first
 * profile kept stands; a later one never replaces it.
 */
export function sermonVoice(db: Database, sermonId: string): VoiceStore {
  const current = and(eq(sermonVoiceProfiles.sermonId, sermonId), eq(sermonVoiceProfiles.promptVersion, PROMPT_VERSION));
  return {
    async load() {
      const [row] = await db.select({ profile: sermonVoiceProfiles.profile }).from(sermonVoiceProfiles).where(current).limit(1);
      return row?.profile ?? null;
    },
    async save(profile) {
      await db.insert(sermonVoiceProfiles).values({ sermonId, promptVersion: PROMPT_VERSION, profile }).onConflictDoNothing();
    },
  };
}
