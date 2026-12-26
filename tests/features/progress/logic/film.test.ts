import { buildFilm, type FilmPlan } from "@/features/progress/logic/film";
import type { PlanStory } from "@/features/progress/types";

type Day = FilmPlan["days"][number];

function aDay(dayNumber: number, over: Partial<Day> = {}): Day {
  return {
    dayNumber,
    reading: { title: `Title ${String(dayNumber)}` },
    progress: { completedSteps: [] },
    scriptureReferences: [],
    quickCheck: null,
    reflectionPrompts: [],
    ...over,
  };
}

const done = (dayNumber: number, over: Partial<Day> = {}) =>
  aDay(dayNumber, { progress: { completedSteps: ["read"] }, ...over });

function aPlan(days: Day[], over: Partial<FilmPlan> = {}): FilmPlan {
  return { title: "Break the Cycle", status: "active", days, ...over };
}

const STORY: PlanStory = {
  days: [
    { day: 1, line: "This day was about what you carry.\nYou don't have to hide it from God." },
    { day: 2, line: "This day was about naming it.\nSaying it out loud takes away its hold." },
    { day: 3, line: "This day was about rest.\nIt was never yours to carry alone." },
  ],
  bigIdea: "Grace carries what you can't.",
  anchor: { reference: "Matthew 11:28", text: "Come to me, all you who are weary." },
  closing: "Carry it lighter now.",
  carry: {
    question: "What do you want to hold onto?",
    options: [
      { id: "c1", day: 1, text: "Notice what I'm carrying" },
      { id: "c2", day: 2, text: "Name it out loud" },
      { id: "c3", day: 3, text: "Give it back to God" },
    ],
  },
};

const nothingWritten = () => "";
const nonePicked: readonly string[] = [];
const keys = (film: ReturnType<typeof buildFilm>) => film.map(({ key }) => key);

describe("buildFilm, with the plan's story", () => {
  it("opens on the planet, tells each day done, the big idea and the passage, asks what they'll carry, and ends on the card", () => {
    const film = buildFilm({
      plan: aPlan([done(1), done(2), aDay(3)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(keys(film)).toEqual([
      "opening",
      "day-1-0",
      "day-1-1",
      "day-2-0",
      "day-2-1",
      "bigIdea-0",
      "passage",
      "close-0",
      "carry",
      "end",
    ]);
  });

  it("tells each line of a day on its own screen, under the day's number and title, in the story's size", () => {
    const film = buildFilm({
      plan: aPlan([done(1), done(2), aDay(3)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(film.find(({ key }) => key === "day-2-1")?.lines).toEqual([
      {
        key: "day-2-1",
        label: "DAY 2 · Title 2",
        text: "Saying it out loud takes away its hold.",
        kind: "filmStory",
      },
    ]);
  });

  it("keeps a day's lines on its colour, each after the first carrying on from the one before", () => {
    const film = buildFilm({
      plan: aPlan([done(1), done(2)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    const scene = (key: string) => film.find((each) => each.key === key);
    expect(scene("day-1-1")?.field).toBe(scene("day-1-0")?.field);
    expect([scene("day-1-0")?.continues, scene("day-1-1")?.continues]).toEqual([false, true]);
  });

  it("groups a day's lines as one, for one bar a day", () => {
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    const scene = (key: string) => film.find((each) => each.key === key);
    expect([scene("day-1-0")?.group, scene("day-1-1")?.group]).toEqual(["day-1", "day-1"]);
  });

  it("parts out a story written before lines, a sentence to a screen", () => {
    const older: PlanStory = {
      ...STORY,
      days: [{ day: 1, line: "You started with what you carry. Then you named it." }],
    };
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: older,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(
      film.filter(({ group }) => group === "day-1").map(({ lines }) => lines[0]?.text),
    ).toEqual(["You started with what you carry.", "Then you named it."]);
  });

  it("changes colour from one day to the next, and again for the big idea", () => {
    const film = buildFilm({
      plan: aPlan([done(1), done(2), done(3)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    const field = (key: string) => film.find((scene) => scene.key === key)?.field;
    expect([field("day-1-0"), field("day-2-0"), field("day-3-0"), field("bigIdea-0")]).toEqual([
      "redLight",
      "blue",
      "redLight",
      "blue",
    ]);
  });

  it("asks what they'll carry on white, with the story's question and options", () => {
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    const carry = film.find(({ key }) => key === "carry");
    expect(carry?.field).toBe("white");
    expect(carry?.lines).toEqual([
      { key: "question", text: "What do you want to hold onto?", kind: "filmStory" },
    ]);
    expect(carry?.carry).toEqual({
      options: ["Notice what I'm carrying", "Name it out loud", "Give it back to God"],
      picked: [],
    });
  });

  it("shows what they picked before as picked, and lists it on the end card", () => {
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: STORY,
      written: nothingWritten,
      picked: ["Name it out loud"],
    });
    expect(film.find(({ key }) => key === "carry")?.carry?.picked).toEqual(["Name it out loud"]);
    expect(film.at(-1)?.end?.kept).toEqual(["Name it out loud"]);
  });

  it("forgets picks that aren't among the story's options any more", () => {
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: STORY,
      written: nothingWritten,
      picked: ["Something from an older story"],
    });
    expect(film.find(({ key }) => key === "carry")?.carry?.picked).toEqual([]);
    expect(film.at(-1)?.end?.kept).toEqual([]);
  });

  it("asks nothing when the story has no question", () => {
    const { carry: _none, ...older } = STORY;
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: older,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(keys(film)).not.toContain("carry");
  });

  it("ends a finished plan on its closing line", () => {
    const film = buildFilm({
      plan: aPlan([done(1), done(2), done(3)], { status: "completed" }),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(film.find(({ key }) => key === "close-0")?.lines[0]).toMatchObject({
      text: "Carry it lighter now.",
      kind: "filmStory",
    });
  });

  it("says how far in a plan part-way through is", () => {
    const film = buildFilm({
      plan: aPlan([done(1), done(2), aDay(3)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(film.find(({ key }) => key === "close-0")?.lines[0]?.text).toBe("Two days in.");
  });
});

describe("buildFilm, their own words", () => {
  const prompts = (id: string) => [{ id, question: `Question ${id}` }];

  it("sets their longest reflection, its question over it and its day under it", () => {
    const answers = new Map([
      ["a", "Short."],
      ["b", "I stopped keeping score."],
    ]);
    const written = (id: string) => answers.get(id) ?? "";
    const film = buildFilm({
      plan: aPlan([
        done(1, { reflectionPrompts: prompts("a") }),
        done(4, { reflectionPrompts: prompts("b") }),
      ]),
      story: null,
      written,
      picked: nonePicked,
    });
    const words = film.find(({ key }) => key === "words");
    expect(words?.field).toBe("paper");
    expect(words?.lines[0]).toMatchObject({
      label: "Question b",
      text: "I stopped keeping score.",
      slow: true,
    });
    expect(words?.foot).toBe("DAY 4");
  });

  it("leaves the scene out when nothing's been written", () => {
    const film = buildFilm({
      plan: aPlan([done(1, { reflectionPrompts: prompts("a") })]),
      story: null,
      written: () => "   ",
      picked: nonePicked,
    });
    expect(keys(film)).not.toContain("words");
  });
});

describe("buildFilm, without a story", () => {
  const romans = { reference: "Romans 5:1–5", book: "Romans" };
  const psalm = { reference: "Psalm 23", book: "Psalms" };

  it("tells how often they showed up, the books they read, and what they remembered", () => {
    const film = buildFilm({
      plan: aPlan([
        done(1, {
          scriptureReferences: [romans, psalm],
          quickCheck: { correctCount: 4, questionCount: 5 },
        }),
        done(2, { scriptureReferences: [romans] }),
        aDay(3, { scriptureReferences: [{ reference: "John 1", book: "John" }] }),
      ]),
      story: null,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(keys(film)).toEqual(["opening", "showedUp", "books", "quickCheck", "close-0", "end"]);
    expect(film.find(({ key }) => key === "showedUp")?.lines[0]?.text).toBe("You showed up twice.");
    expect(film.find(({ key }) => key === "books")?.lines.map(({ text }) => text)).toEqual([
      "Romans",
      "Psalms",
      "Two books.",
    ]);
    expect(film.find(({ key }) => key === "quickCheck")?.lines[0]?.text).toBe("4 of 5");
  });

  it("leaves Quick Check out when none was taken", () => {
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: null,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(keys(film)).not.toContain("quickCheck");
  });

  it("ends a finished plan by naming it", () => {
    const film = buildFilm({
      plan: aPlan([done(1)], { status: "completed" }),
      story: null,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(film.find(({ key }) => key === "close-0")?.lines[0]?.text).toBe(
      "You finished Break the Cycle.",
    );
  });
});

describe("buildFilm, its opening", () => {
  it("opens on white, so the planet looks as it does on Progress", () => {
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: null,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(film[0]?.field).toBe("white");
  });
});

describe("buildFilm, before anything's done", () => {
  it("is only the planet and the card", () => {
    const film = buildFilm({
      plan: aPlan([aDay(1), aDay(2)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(keys(film)).toEqual(["opening", "end"]);
  });
});

describe("buildFilm, the end card", () => {
  it("names the plan and counts what was done", () => {
    const film = buildFilm({
      plan: aPlan([
        done(1, { scriptureReferences: [{ reference: "Psalm 23", book: "Psalms" }] }),
        aDay(2),
      ]),
      story: null,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(film.at(-1)?.end).toEqual({
      title: "Break the Cycle",
      facts: "1 DAY · 1 BOOK",
      kept: [],
    });
  });
});

describe("buildFilm, a line to a screen", () => {
  it("lays the passage on the big idea's colour, carrying on from it", () => {
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    const scene = (key: string) => film.find((each) => each.key === key);
    expect(scene("passage")?.field).toBe(scene("bigIdea-0")?.field);
    expect(scene("passage")?.continues).toBe(true);
  });

  it("holds a label only where the screen before had the same one, never the passage's", () => {
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: STORY,
      written: nothingWritten,
      picked: nonePicked,
    });
    const held = (key: string) => film.find((each) => each.key === key)?.labelHeld === true;
    expect([held("day-1-0"), held("day-1-1"), held("passage")]).toEqual([false, true, false]);
  });

  it("groups a big idea told in several lines under one bar", () => {
    const film = buildFilm({
      plan: aPlan([done(1)]),
      story: { ...STORY, bigIdea: "Grace is given.\nIt carries you." },
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(film.filter(({ group }) => group === "bigIdea")).toHaveLength(2);
  });

  it("never parts a plan's name across screens when it closes on it", () => {
    const film = buildFilm({
      plan: aPlan([done(1), done(2), done(3)], {
        status: "completed",
        title: "Be Still. Know God",
      }),
      story: null,
      written: nothingWritten,
      picked: nonePicked,
    });
    expect(film.filter(({ group }) => group === "close")).toHaveLength(1);
  });

  it("spends no colour on a day the story doesn't tell, so no two days in a row match", () => {
    const film = buildFilm({
      plan: aPlan([done(1), done(2), done(3)]),
      story: { ...STORY, days: STORY.days.filter(({ day }) => day !== 2) },
      written: nothingWritten,
      picked: nonePicked,
    });
    const field = (key: string) => film.find((scene) => scene.key === key)?.field;
    expect(field("day-3-0")).not.toBe(field("day-1-0"));
  });
});
