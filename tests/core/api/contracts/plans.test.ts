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

describe("a plan's story", () => {
  const STORY = {
    days: [{ day: 1, line: "You started with what you've been carrying." }],
    bigIdea: "What you can't carry, grace already has.",
    anchor: { reference: "Matthew 11:28", text: "Come to Me, all you who are weary." },
    closing: "Go on carrying it lighter.",
  };

  it("keeps the story the plan is told back with", () => {
    const parsed = getPlanResponseSchema.parse({ plan: { ...aPlan(), story: STORY } });
    expect(parsed.plan.story).toEqual(STORY);
  });

  it("reads a plan without a story as having none", () => {
    const parsed = getPlanResponseSchema.parse({ plan: { ...aPlan(), story: null } });
    expect(parsed.plan.story).toBeNull();
  });

  it("reads a plan saved before stories existed as having none", () => {
    expect(getPlanResponseSchema.parse({ plan: aPlan() }).plan.story).toBeNull();
  });

  it("reads a story it can't trust as none, and still opens the plan", () => {
    const broken = { ...STORY, days: [] };
    const parsed = getPlanResponseSchema.parse({ plan: { ...aPlan(), story: broken } });
    expect(parsed.plan.story).toBeNull();
  });

  it("keeps a story whose days take as many lines as the server allows", () => {
    const full = {
      ...STORY,
      days: [{ day: 1, line: "x".repeat(1000) }],
      bigIdea: "x".repeat(450),
      closing: "x".repeat(360),
    };
    expect(getPlanResponseSchema.parse({ plan: { ...aPlan(), story: full } }).plan.story).toEqual(
      full,
    );
  });

  it("reads a story too long to show as none, and still opens the plan", () => {
    const long = { ...STORY, bigIdea: "x".repeat(451) };
    expect(getPlanResponseSchema.parse({ plan: { ...aPlan(), story: long } }).plan.story).toBeNull();
  });

  const CARRY = {
    question: "What do you want to hold onto?",
    options: [
      { id: "c1", day: 1, text: "Notice what I've been carrying" },
      { id: "c2", day: 1, text: "Bring it to Jesus first" },
      { id: "c3", day: 1, text: "Rest without earning it" },
    ],
  };

  it("keeps a day told in a few warm sentences", () => {
    const line =
      "You started by looking at the places in your heart that have gotten hard over time. That can be uncomfortable, and you didn't look away from it. That matters more than you might think.";
    const story = { ...STORY, days: [{ day: 1, line }] };
    expect(getPlanResponseSchema.parse({ plan: { ...aPlan(), story } }).plan.story?.days[0]?.line).toBe(line);
  });

  it("keeps the question the film ends on, with its options", () => {
    const story = { ...STORY, carry: CARRY };
    expect(getPlanResponseSchema.parse({ plan: { ...aPlan(), story } }).plan.story?.carry).toEqual(CARRY);
  });

  it("reads a story with more options than the film offers as none", () => {
    const options = [1, 2, 3, 4, 5, 6].map((n) => ({ id: `c${String(n)}`, day: 1, text: "More" }));
    const story = { ...STORY, carry: { ...CARRY, options } };
    expect(getPlanResponseSchema.parse({ plan: { ...aPlan(), story } }).plan.story).toBeNull();
  });
});
