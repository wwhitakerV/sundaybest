import { hashString } from "@/utils/random/hashString";
import { mulberry32 } from "@/utils/random/mulberry32";
import type { SculptureProgress } from "./sculpture-recipe";
import { dayShare } from "./sculpture-places";

/** The words a day of a plan gives its inscription: its Scripture's references, its prayer, and what was written in Reflect. */
type InscriptionDay = {
  scripture?: readonly string[];
  pray?: string;
  reflect?: readonly string[];
};

/** Each day's words, by day number (from 1). */
export type InscriptionTexts = Readonly<Record<number, InscriptionDay>>;

/** The steps that inscribe, in the order their words are set within a day. */
const INSCRIBING = ["scripture", "pray", "reflect"] as const;
type Inscribing = (typeof INSCRIBING)[number];

/** Three bands at most, each of three lines. */
const BANDS = 3;
const LINES = 3;
/** Letters to a line: one line runs once round the sphere, in an even-width face. */
const LINE_CHARS = 150;
/**
 * Each step's share of the letters a plan's words take, shared out across
 * its days, like its formations.
 */
const SHARE: Readonly<Record<Inscribing, number>> = { scripture: 250, pray: 550, reflect: 250 };
const SHARE_TOTAL = SHARE.scripture + SHARE.pray + SHARE.reflect;
/** How much of its room a finished plan's inscription fills when it's told nothing else: half. */
const FILL = 0.5;

/** Each step's whole-plan count of `letters`, by its share: whole numbers adding up to exactly `letters`. */
function stepLetters(step: Inscribing, letters: number): number {
  const index = INSCRIBING.indexOf(step);
  const before = INSCRIBING.slice(0, index).reduce((sum, each) => sum + SHARE[each], 0);
  const upTo = before + SHARE[step];
  return Math.floor((letters * upTo) / SHARE_TOTAL) - Math.floor((letters * before) / SHARE_TOTAL);
}
/** Words to a run, when a prayer or a reflection is chopped. */
const RUN = 4;
/** Between runs, and between references. */
const BETWEEN = " · ";
/** Blank letters kept at the end of every step's place, so one step's words never run into the next's. */
const GAP = 3;

function words(text: string): string[] {
  return text.toUpperCase().split(/\s+/).filter(Boolean);
}

/** Words chopped into short runs, set apart. */
function chopped(text: string): string {
  const all = words(text);
  const runs = Array.from({ length: Math.ceil(all.length / RUN) }, (_, index) =>
    all.slice(index * RUN, index * RUN + RUN).join(" "),
  );
  return runs.join(BETWEEN);
}

/** What a step of a day inscribes, before it's fitted to its place: nothing, when it gave no words. */
function wordsOf(step: Inscribing, day: InscriptionDay | undefined): string {
  if (step === "scripture") return words((day?.scripture ?? []).join(BETWEEN)).join(" ");
  if (step === "pray") return chopped(day?.pray ?? "");
  return (day?.reflect ?? []).map(chopped).filter(Boolean).join(BETWEEN);
}

/**
 * A step's words fitted exactly to its place, `length` letters: repeated
 * when they're shorter than it (a plan of one day has one prayer, but as
 * much room as a week's), cut at the last whole word that fits, and the
 * rest left blank.
 */
function fitted(text: string, length: number): string {
  const room = length - GAP;
  if (!text || room <= 0) return " ".repeat(Math.max(0, length));
  let filled = text;
  while (filled.length < room) filled += BETWEEN + text;
  const cut = filled.length > room ? filled.lastIndexOf(" ", room) : filled.length;
  const kept = filled.slice(0, cut > 0 ? cut : room).replace(/[\s·]+$/u, "");
  return kept.padEnd(length, " ");
}

/**
 * A plan's inscription so far: up to three bands of three lines each, every
 * line the same number of letters, read across the middle band first, then
 * the one above it, then the one below. Each day's Scripture, Pray and
 * Reflect has its own fixed place in it — set by the plan's length alone —
 * filled with its words once that step's done, blank till then. So a word,
 * once inscribed, never moves, whatever order steps are done in.
 */
export function inscription(input: {
  lengthDays: number;
  texts: InscriptionTexts;
  progress: SculptureProgress;
  /** How much of its room the finished plan's inscription fills (0–1; about three quarters when not given). */
  fill?: number;
}): string[][] {
  const days = Math.max(1, Math.round(input.lengthDays));
  const letters = Math.round(
    Math.min(1, Math.max(0, input.fill ?? FILL)) * BANDS * LINES * LINE_CHARS,
  );
  let stream = "";
  for (let day = 1; day <= days; day += 1) {
    const done = input.progress[day] ?? [];
    for (const step of INSCRIBING) {
      const length = dayShare(stepLetters(step, letters), day, days);
      stream += fitted(done.includes(step) ? wordsOf(step, input.texts[day]) : "", length);
    }
  }
  const whole = stream.padEnd(BANDS * LINES * LINE_CHARS, " ");
  return Array.from({ length: BANDS }, (_, band) =>
    Array.from({ length: LINES }, (_, line) => {
      const from = (band * LINES + line) * LINE_CHARS;
      return whole.slice(from, from + LINE_CHARS);
    }),
  );
}

/**
 * The axis a plan's bands run round: its own, at any angle, the same every
 * time — drawn evenly from every direction there is, so no angle is
 * favoured. The bands are rings round it, parallel and far apart.
 */
export function inscriptionAxis(
  planId: string,
  version: number,
): { x: number; y: number; z: number } {
  const random = mulberry32(hashString(`${planId}|v${version}|inscription`));
  const y = random() * 2 - 1;
  const around = random() * Math.PI * 2;
  const across = Math.sqrt(1 - y * y);
  return { x: across * Math.cos(around), y, z: across * Math.sin(around) };
}
