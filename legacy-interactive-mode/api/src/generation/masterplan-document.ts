import { FACULTIES, type SermonPoint } from "./journey.js";
import type { Masterplan } from "./stages/masterplan.js";
import type { WordBank } from "./word-bank.js";

/** One day as the masterplan document is built from it: its outline facts, and its masterplan once written. */
export interface DocumentDay {
  dayNumber: number;
  title: string;
  passage: string;
  pointIds: readonly string[];
  masterplan: Masterplan | null;
}

const block = (number: number | null) => (number === null ? null : `b${number}`);

/**
 * The whole masterplan in the shape it was designed in: the sermon, the voice
 * profile, the word bank by part of speech, the sermon's points, and each day
 * with its central teaching, argument, six stages, closing, and where tomorrow
 * begins. Blocks are written as the transcript numbers them ("b12").
 */
export function masterplanDocument(source: { title: string; speakerName: string | null; voice: unknown; wordBank: WordBank; points: readonly SermonPoint[]; days: readonly DocumentDay[] }) {
  return {
    sermon: { title: source.title, speakerName: source.speakerName },
    voice: source.voice,
    wordBank: source.wordBank,
    points: source.points.map((point) => ({ id: point.id, kind: point.kind, statement: point.statement, block: block(point.block) })),
    days: source.days.map((day, index) => {
      const next = source.days[index + 1];
      const plan = day.masterplan;
      return {
        dayNumber: day.dayNumber,
        title: day.title,
        passage: day.passage,
        centralTeaching: plan?.centralTeaching ?? null,
        argument: plan?.argument.map((step) => ({ ...step, block: block(step.block) })) ?? [],
        stages: plan ? Object.fromEntries(FACULTIES.map((faculty) => [faculty, stageOf(plan, faculty)])) : null,
        closing: plan ? { truth: { ...plan.closing.truth, block: block(plan.closing.truth.block) } } : null,
        tomorrow: next ? { points: [...next.pointIds] } : null,
        notes: plan?.notes ?? [],
      };
    }),
  };
}

/** One stage's facts, blocks written as the transcript numbers them, its verse with the words it turns on. */
function stageOf(plan: Masterplan, faculty: (typeof FACULTIES)[number]) {
  const stage = plan.stages[faculty] as Masterplan["stages"][typeof faculty] & Record<string, unknown>;
  const { pointId, focus, sourceBlocks, verse, ...facts } = stage;
  const blocked = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(blocked);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, key === "block" ? block(inner as number | null) : blocked(inner)]));
    }
    return value;
  };
  return {
    pointId, focus, sourceBlocks: sourceBlocks.map((number) => block(number)),
    verse: verse ? { reference: verse.reference, highlightBSB: verse.phraseBSB, highlightKJV: verse.phraseKJV } : null,
    ...(blocked(facts) as Record<string, unknown>),
  };
}
