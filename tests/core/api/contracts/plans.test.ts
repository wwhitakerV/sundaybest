import { getPlanResponseSchema } from "@/core/api/contracts";
import { aPlan } from "../../../factories/api-plans";

describe("a plan's days", () => {
  it("reads a day saved before a day read several passages as reading its own alone", () => {
    const [day] = aPlan().days;
    expect(day?.scriptureReferences).toEqual([day?.scriptureReference]);
  });

  it("keeps every passage a day reads, its own first", () => {
    const plan = aPlan({ lengthDays: 1 });
    const own = plan.days[0]!.scriptureReference;
    const psalm = { ...own, id: "00000000-0000-4000-8000-0000000000ff", reference: "Psalm 23:1-6" };
    const parsed = getPlanResponseSchema.parse({
      plan: { ...plan, days: [{ ...plan.days[0], scriptureReferences: [own, psalm] }] },
    });
    expect(parsed.plan.days[0]?.scriptureReferences.map(({ reference }) => reference)).toEqual([
      "John 3:1",
      "Psalm 23:1-6",
    ]);
  });

  it("keeps the day's one-line summary", () => {
    const plan = aPlan({ lengthDays: 1 });
    const parsed = getPlanResponseSchema.parse({
      plan: { ...plan, days: [{ ...plan.days[0], summary: "The word falls on every ground" }] },
    });
    expect(parsed.plan.days[0]?.summary).toBe("The word falls on every ground");
  });

  it("reads a day saved before days had a summary as having none", () => {
    const plan = aPlan({ lengthDays: 1 });
    const { summary: _summary, ...older } = { ...plan.days[0]!, summary: undefined };
    const parsed = getPlanResponseSchema.parse({ plan: { ...plan, days: [older] } });
    expect(parsed.plan.days[0]?.summary).toBeNull();
  });
});

describe("a day's Quick Check standing", () => {
  const standing = {
    id: "00000000-0000-4000-8000-0000000000aa",
    status: "notStarted",
    questionCount: 10,
    answeredCount: 0,
    correctCount: 0,
  } as const;
  const withQuickCheck = (quickCheck: object) => {
    const plan = aPlan({ lengthDays: 1 });
    return getPlanResponseSchema.parse({ plan: { ...plan, days: [{ ...plan.days[0], quickCheck }] } })
      .plan.days[0]?.quickCheck;
  };

  it("keeps what it covers, told before it's started", () => {
    const breakdown = {
      sermon: 6,
      scripture: 4,
      finishTheVerse: 2,
      scriptureReferences: ["Genesis 16:13", "Psalm 139:7"],
    };
    expect(withQuickCheck({ ...standing, breakdown })?.breakdown).toEqual(breakdown);
  });

  it("reads one saved before standings said what they cover as covering nothing known", () => {
    expect(withQuickCheck(standing)?.breakdown ?? null).toBeNull();
  });

  it("refuses a negative count", () => {
    expect(() =>
      withQuickCheck({
        ...standing,
        breakdown: { sermon: -1, scripture: 4, finishTheVerse: 0, scriptureReferences: [] },
      }),
    ).toThrow();
  });
});
