import { planGathered } from "@/entities/plan";
import type { FilmField } from "@/theme";
import type { PlanStory } from "../types";
import { booksLine, daysInLine, endFacts, finishedLine, showedUpLine } from "./film-copy";
import { parted } from "./film-parts";
import { storyLines } from "./story-lines";

/** A plan as far as its film needs it. */
export type FilmPlan = {
  title: string;
  status: string;
  days: readonly {
    dayNumber: number;
    /** The day's title, named over its lines. */
    reading: { title: string };
    progress: { completedSteps: readonly string[] };
    scriptureReferences: readonly { reference: string; book: string }[];
    quickCheck: { correctCount: number | null; questionCount: number | null } | null;
    reflectionPrompts: readonly { id: string; question: string }[];
  }[];
};

/**
 * One line of a scene: its words (typed in), in a film text role —
 * `filmStory` for the plan's story, a short screen's words at a time; a small label
 * over it ("DAY 1 · its title", a passage's reference, a reflection's question); `slow`
 * for a reader's own words, typed slower.
 */
export type FilmLine = {
  key: string;
  text: string;
  kind: "filmLine" | "filmHero" | "filmStory" | "scripture";
  label?: string;
  slow?: boolean;
};

/** The question the film ends on (typed as its scene's line): its options, and those the reader picked before. */
type FilmCarry = {
  options: readonly string[];
  picked: readonly string[];
};

/**
 * A scene of the film, on its colour `field`: the opening (the planet, the
 * plan's name as its `caption`), a scene of typed `lines` (a `foot` under
 * them), the question of what they'll carry (`carry`), or the end card
 * (`end`: the plan's name, its numbers, and what they said they'd carry).
 * A part told a line to a screen — a day, the big idea, the close — shares
 * a `group` (one bar for it all; a scene's own key otherwise), and each
 * screen after its first `continues` on its colour, with no wash.
 */
export type FilmScene = {
  key: string;
  field: FilmField;
  kind: "opening" | "story" | "carry" | "end";
  group?: string;
  continues?: boolean;
  /** Its label is the screen before's, already there: it's held, never fading in again. */
  labelHeld?: boolean;
  lines: readonly FilmLine[];
  caption?: string;
  foot?: string;
  carry?: FilmCarry;
  end?: { title: string; facts: string; kept: readonly string[] };
};

type Day = FilmPlan["days"][number];

const isDone = (day: Day) => day.progress.completedSteps.length > 0;

/** A scene of typed lines. */
function told(key: string, field: FilmField, lines: FilmLine[], foot?: string): FilmScene {
  return { key, field, kind: "story", lines, ...(foot !== undefined && { foot }) };
}

/** The other of the story's two colours: no two days in a row look the same. */
const otherField = (field: FilmField): FilmField => (field === "redLight" ? "blue" : "redLight");

/** The plan's own story, a line to a screen: each day done under its number and title, the big idea, the passage. */
function storyScenes(done: readonly Day[], story: PlanStory): FilmScene[] {
  let field: FilmField = "blue";
  const days = done.flatMap((day) => {
    const lines = storyLines(story.days.find((entry) => entry.day === day.dayNumber)?.line ?? "");
    // A day the story doesn't tell spends no colour: no two days in a row look the same.
    if (lines.length === 0) return [];
    field = otherField(field);
    const label = `DAY ${String(day.dayNumber)} · ${day.reading.title}`;
    return parted(`day-${String(day.dayNumber)}`, field, lines, "filmStory", label);
  });
  const ideaField = otherField(field);
  const idea = parted("bigIdea", ideaField, storyLines(story.bigIdea), "filmStory");
  const { reference, text } = story.anchor;
  const passage = told("passage", ideaField, [
    { key: "passage", label: reference, text, kind: "scripture" },
  ]);
  // On the big idea's colour, carrying on from it; washing in itself when there's none.
  return [...days, ...idea, { ...passage, continues: idea.length > 0 }];
}

/** The question the film ends on, when the story has one: what they picked before, if it's still offered. */
function carryScene(story: PlanStory | null, picked: readonly string[]): FilmScene | null {
  if (!story?.carry) return null;
  const options = story.carry.options.map(({ text }) => text);
  const carry = { options, picked: picked.filter((pick) => options.includes(pick)) };
  const question: FilmLine = { key: "question", text: story.carry.question, kind: "filmStory" };
  return { key: "carry", field: "white", kind: "carry", lines: [question], carry };
}

/** Without a story: how often they showed up, the books they read, what they remembered. */
function countedScenes(
  done: readonly Day[],
  quickCheck: { right: number; missed: number } | null,
): FilmScene[] {
  // In the order they were read, each once.
  const books = [
    ...new Set(done.flatMap((day) => day.scriptureReferences.map(({ book }) => book))),
  ];
  const scenes = [
    told("showedUp", "redLight", [
      { key: "times", text: showedUpLine(done.length), kind: "filmHero" },
    ]),
  ];
  if (books.length > 0) {
    const named = books.map((book): FilmLine => ({ key: book, text: book, kind: "filmLine" }));
    scenes.push(
      told("books", "blue", [
        ...named,
        { key: "count", text: booksLine(books.length), kind: "filmHero" },
      ]),
    );
  }
  if (quickCheck) {
    const asked = quickCheck.right + quickCheck.missed;
    scenes.push(
      told("quickCheck", "redLight", [
        { key: "score", text: `${String(quickCheck.right)} of ${String(asked)}`, kind: "filmHero" },
        { key: "remembered", text: "remembered.", kind: "filmLine" },
      ]),
    );
  }
  return scenes;
}

/** Their longest reflection, its question over it and its day under it — or none. */
function wordsScene(plan: FilmPlan, written: (id: string) => string): FilmScene | null {
  const answers = plan.days.flatMap((day) =>
    day.reflectionPrompts.map((prompt) => ({
      day: day.dayNumber,
      question: prompt.question,
      text: written(prompt.id).trim(),
    })),
  );
  const longest = answers.reduce<(typeof answers)[number] | null>(
    (best, answer) => (answer.text.length > (best?.text.length ?? 0) ? answer : best),
    null,
  );
  if (!longest) return null;
  return told(
    "words",
    "paper",
    [{ key: "words", label: longest.question, text: longest.text, kind: "filmLine", slow: true }],
    `DAY ${String(longest.day)}`,
  );
}

/**
 * "What you covered", scene by scene: the planet and the plan's name; then —
 * once anything's done — the plan's story, a line to a screen (each day
 * done under its number and title, its big idea, then its passage) or, without one, what they did (how often they
 * showed up, the books, Quick Check); their longest reflection, when they
 * wrote one; the close (a finished plan's closing line, or how far in they
 * are); the story's question of what they'll carry (`picked`, what they said
 * before); and the end card, with the plan's numbers and their picks.
 */
export function buildFilm(input: {
  plan: FilmPlan;
  story: PlanStory | null;
  written: (id: string) => string;
  picked: readonly string[];
}): FilmScene[] {
  const { plan, story, written, picked } = input;
  const done = plan.days.filter(isDone);
  const gathered = planGathered({ days: done }, 0);
  // On white, as Progress is: the planet's look never has to change for the film.
  const opening: FilmScene = {
    key: "opening",
    field: "white",
    kind: "opening",
    lines: [],
    caption: plan.title,
  };
  const carry = done.length > 0 ? carryScene(story, picked) : null;
  const end: FilmScene = {
    key: "end",
    field: "white",
    kind: "end",
    lines: [],
    end: {
      title: plan.title,
      facts: endFacts({
        days: done.length,
        books: gathered.books,
        quickCheck: gathered.quickCheck,
      }),
      kept: carry?.carry?.picked ?? [],
    },
  };
  if (done.length === 0) return [opening, end];

  const finished = plan.status === "completed";
  const closing = finished && story ? story.closing : null;
  // The app's own close is one line, however its plan's name is punctuated.
  const close = closing
    ? parted("close", "red", storyLines(closing), "filmStory")
    : parted(
        "close",
        "red",
        [finished ? finishedLine(plan.title) : daysInLine(done.length)],
        "filmLine",
      );
  const words = wordsScene(plan, written);
  return [
    opening,
    ...(story ? storyScenes(done, story) : countedScenes(done, gathered.quickCheck)),
    ...(words ? [words] : []),
    ...close,
    ...(carry ? [carry] : []),
    end,
  ];
}
