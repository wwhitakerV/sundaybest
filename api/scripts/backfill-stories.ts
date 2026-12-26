import "dotenv/config";

import { env } from "../src/config/env.js";
import { createDatabase } from "../src/db/client.js";
import type { PlanStoryRecord } from "../src/generation/story/write-story.js";
import { createPlanGenerationProvider } from "../src/providers/plan-generation-provider.js";
import { findPlansForStory, writeStoryFor, type StoryTarget } from "../src/worker/plan-story.js";

// Writes "What you covered"'s story for plans written before the story step,
// or for any that need it again. Which plans:
//   --plan "Social Dallas" (repeatable): a ready plan whose title has these
//     words — it stops, listing them, when more than one does;
//   --id <uuid> (repeatable): a plan by its id;
//   --missing: the most recent ready plans without a story (--limit N, 50).
// A dry run unless --write: it prints each story to read first and keeps
// nothing. With --write it keeps each (`plans.story`). One model call a plan.
const args = process.argv.slice(2);
const all = (name: string) => args.flatMap((arg, at) => (arg === name && args[at + 1] ? [args[at + 1]!] : []));
const write = args.includes("--write");
const limit = Number(all("--limit")[0] ?? 50);
if (!Number.isInteger(limit) || limit < 1) throw new Error("--limit takes a whole number above 0");

const generator = createPlanGenerationProvider(env);
if (!generator.writeStory) throw new Error("Set OPENAI_API_KEY: only the OpenAI provider writes stories");
const { db, close } = createDatabase(env);

function told(target: StoryTarget, story: PlanStoryRecord | null): string {
  if (!story) return `${target.title}\n  (no story: it couldn't be written)\n`;
  return [
    target.title,
    ...story.days.map(({ day, line }) => `  Day ${String(day)}: ${line}`),
    `  Big idea: ${story.bigIdea}`,
    `  Anchor: ${story.anchor.reference} — ${story.anchor.text}`,
    `  Closing: ${story.closing}`,
    "",
  ].join("\n");
}

try {
  const byId = all("--id").map((id) => ({ id, title: id }));
  const targets = [
    ...byId,
    ...(await findPlansForStory(db, { names: all("--plan"), missing: args.includes("--missing"), limit })),
  ];
  if (targets.length === 0) throw new Error('Name plans with --plan "Title words" or --id, or use --missing');
  let written = 0;
  for (const target of targets) {
    const story = await writeStoryFor(db, generator, target.id, { save: write });
    if (story) written += 1;
    process.stdout.write(`${told(target, story)}\n`);
  }
  process.stdout.write(`${String(targets.length)} plans, ${String(written)} stories. ${write ? "Kept." : "Dry run: nothing kept."}\n`);
} finally {
  await close();
}
