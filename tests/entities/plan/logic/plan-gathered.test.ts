import { planGathered } from "@/entities/plan";

const day = (
  references: { reference: string; book: string }[],
  quickCheck: { correctCount: number | null; questionCount: number | null } | null = null,
) => ({ scriptureReferences: references, quickCheck });

describe("planGathered", () => {
  it("counts each passage and each book once, however many days read them", () => {
    const gathered = planGathered(
      {
        days: [
          day([{ reference: "Romans 5:1–5", book: "Romans" }]),
          day([
            { reference: "Romans 5:1–5", book: "Romans" },
            { reference: "Psalm 23", book: "Psalms" },
          ]),
        ],
      },
      3,
    );

    expect(gathered).toMatchObject({ passages: 2, books: 2, notes: 3 });
  });

  it("adds up its Quick Checks' answers remembered and missed", () => {
    const gathered = planGathered(
      {
        days: [
          day([], { correctCount: 4, questionCount: 5 }),
          day([], { correctCount: 3, questionCount: 3 }),
        ],
      },
      0,
    );

    expect(gathered.quickCheck).toEqual({ right: 7, missed: 1 });
  });

  it("has no Quick Check when it asked nothing", () => {
    const gathered = planGathered(
      { days: [day([], { correctCount: null, questionCount: null }), day([])] },
      0,
    );

    expect(gathered.quickCheck).toBeNull();
  });

  it("counts the Quick Checks taken, not those still waiting to be", () => {
    const gathered = planGathered(
      {
        days: [
          day([], { correctCount: 4, questionCount: 5 }),
          day([], { correctCount: null, questionCount: 5 }),
          day([], { correctCount: 0, questionCount: 3 }),
          day([]),
        ],
      },
      0,
    );

    expect(gathered.quickChecks).toBe(2);
  });
});
