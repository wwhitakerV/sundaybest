import type { Reflection } from "@/features/progress/logic/reflections";
import {
  buildReflectionSections,
  describeReflectionHead,
  describeWordsCaption,
  reflectionMarks,
} from "@/features/progress/logic/your-words";

const TODAY = "2026-09-30";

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
    expect(describeWordsCaption(14)).toBe("14 REFLECTIONS · ON THIS PHONE");
    expect(describeWordsCaption(1)).toBe("1 REFLECTION · ON THIS PHONE");
  });

  it("says nothing before anything's written", () => {
    expect(describeWordsCaption(0)).toBeNull();
  });
});

describe("buildReflectionSections", () => {
  const sections = buildReflectionSections(
    [
      reflection({ id: "p3", dayNumber: 3, writtenOn: "2026-09-10" }),
      reflection({ id: "p1", dayNumber: 1, writtenOn: "2026-09-08" }),
      reflection({
        id: "h2",
        planId: "hope",
        planTitle: "Living Hope",
        dayNumber: 2,
        writtenOn: "2026-09-20",
      }),
    ],
    TODAY,
  );

  it("puts the plan written in most lately first", () => {
    expect(sections.map((section) => section.planId)).toEqual(["hope", "peace"]);
  });

  it("lists a plan's reflections by day, 1, 2, 3", () => {
    expect(sections[1]?.rows.map((row) => row.id)).toEqual(["p1", "p3"]);
  });

  it("gives each its question, and its day and date", () => {
    expect(sections[1]?.rows[0]).toEqual({
      id: "p1",
      question: "Where did you see grace this week?",
      detail: "Day 1 · Sep 8",
    });
  });
});

describe("describeReflectionHead", () => {
  it("labels a reflection with its day and passage, in capitals", () => {
    expect(describeReflectionHead(reflection())).toBe("DAY 3 · ROMANS 5:1-5");
  });
});
