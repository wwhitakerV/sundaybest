import type { Reflection } from "@/features/progress/logic/reflections";
import {
  buildReflectionSections,
  describeReflectionHead,
  describeWordsCaption,
  reflectionMarks,
} from "@/features/progress/logic/your-words";

function reflection(changes: Partial<Reflection> = {}): Reflection {
  return {
    id: "r1",
    question: "Where did you see grace this week?",
    reference: "Romans 5:1-5",
    planId: "peace",
    planTitle: "Peace with God",
    thumbnailUrl: null,
    dayNumber: 3,
    answer: "In my sister's patience.",
    writtenOn: "2026-09-24",
    lines: [],
    search: "",
    ...changes,
  };
}

describe("reflectionMarks", () => {
  it("marks each book written about in red, once for each reflection there", () => {
    const marks = reflectionMarks([
      reflection({ id: "a" }),
      reflection({ id: "b", reference: "Romans 8:1" }),
      reflection({ id: "c", reference: "Psalm 23:1" }),
    ]);
    expect(marks.get("Romans")).toEqual([{ tone: "accent", weight: 2 }]);
    expect(marks.get("Psalms")).toEqual([{ tone: "accent", weight: 1 }]);
  });

  it("marks nothing for a passage it can't place", () => {
    expect(reflectionMarks([reflection({ reference: "The sermon" })]).size).toBe(0);
  });
});

describe("describeWordsCaption", () => {
  it("counts what's written, and where it's kept", () => {
    expect(describeWordsCaption(14)).toBe("14 reflections · on this phone");
    expect(describeWordsCaption(1)).toBe("1 reflection · on this phone");
  });

  it("says nothing before anything's written", () => {
    expect(describeWordsCaption(0)).toBeNull();
  });
});

describe("buildReflectionSections", () => {
  const sections = buildReflectionSections([
    reflection({ id: "p3", dayNumber: 3, writtenOn: "2026-09-10" }),
    reflection({ id: "p1", dayNumber: 1, writtenOn: "2026-09-08" }),
    reflection({
      id: "h2",
      planId: "hope",
      planTitle: "Living Hope",
      dayNumber: 2,
      writtenOn: "2026-09-20",
    }),
  ]);

  it("puts the plan written in most lately first", () => {
    expect(sections.map((section) => section.planId)).toEqual(["hope", "peace"]);
  });

  it("lists a plan's reflections by day, 1, 2, 3", () => {
    expect(sections[1]?.rows.map((row) => row.id)).toEqual(["p1", "p3"]);
  });

  it("gives each its question, what was written, and its day — no date", () => {
    expect(sections[1]?.rows[0]).toEqual({
      id: "p1",
      question: "Where did you see grace this week?",
      answer: "In my sister's patience.",
      meta: "Day 1",
    });
  });

  it("counts the notes added to one beside its day", () => {
    const [section] = buildReflectionSections([
      reflection({
        lines: [
          { writtenOn: "2026-09-25", text: "Again." },
          { writtenOn: "2026-09-26", text: "And again." },
        ],
      }),
      reflection({ id: "r2", dayNumber: 4, lines: [{ writtenOn: "2026-09-25", text: "Once." }] }),
    ]);
    expect(section?.rows.map((row) => row.meta)).toEqual(["Day 3 · 2 notes", "Day 4 · 1 note"]);
  });
});

describe("describeReflectionHead", () => {
  it("labels a reflection with its day and passage, in capitals", () => {
    expect(describeReflectionHead(reflection())).toBe("DAY 3 · ROMANS 5:1-5");
  });
});
