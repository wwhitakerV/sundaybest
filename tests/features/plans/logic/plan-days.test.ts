import {
  describeContinue,
  describeDayLabel,
  getReadingTaste,
  settleStageFit,
} from "@/features/plans/logic/plan-days";

const day = (
  status: string,
  completedSteps: ("read" | "scripture" | "reflect" | "pray")[] = [],
  extra: { scheduledOn?: string | null; completedAt?: string | null; quiz?: string | null } = {},
) => ({
  dayNumber: 3,
  status,
  scheduledOn: extra.scheduledOn ?? null,
  completedAt: extra.completedAt ?? null,
  completedSteps,
  quickCheckStatus: extra.quiz ?? null,
});

describe("describeDayLabel", () => {
  it("names the day the plan's on as today", () => {
    expect(describeDayLabel(day("inProgress"), { today: true })).toEqual({
      day: "DAY 3",
      standing: "TODAY",
      now: true,
    });
  });

  it("says when a finished day was finished", () => {
    expect(
      describeDayLabel(day("completed", [], { completedAt: "2026-11-03T08:00:00.000Z" }), {
        today: false,
      }),
    ).toEqual({ day: "DAY 3", standing: "FINISHED NOV 3", now: false });
  });

  it("says when a day not open yet opens", () => {
    expect(
      describeDayLabel(day("locked", [], { scheduledOn: "2026-11-05" }), { today: false }),
    ).toEqual({ day: "DAY 3", standing: "OPENS NOV 5", now: false });
  });

  it("gives any other day just its number", () => {
    expect(describeDayLabel(day("available"), { today: false })).toEqual({
      day: "DAY 3",
      standing: null,
      now: false,
    });
  });
});

describe("describeContinue", () => {
  it("continues an open day at the step waiting, naming it", () => {
    expect(
      describeContinue(day("inProgress", ["read", "scripture"]), { planReady: false }),
    ).toEqual({
      label: "Continue · Reflect",
      waiting: false,
      opens: "reflect",
    });
  });

  it("goes on to the Quick Check with Reflect left undone once Pray's done", () => {
    expect(
      describeContinue(day("inProgress", ["read", "scripture", "pray"], { quiz: "notStarted" }), {
        planReady: false,
        todayDate: "2026-11-21",
      }),
    ).toEqual({ label: "Continue · Quick Check", waiting: false, opens: "quickCheck" });
  });

  it("goes on to the Quick Check once the day's steps are done", () => {
    expect(
      describeContinue(
        day("inProgress", ["read", "scripture", "reflect", "pray"], { quiz: "notStarted" }),
        {
          planReady: false,
        },
      ),
    ).toEqual({ label: "Continue · Quick Check", waiting: false, opens: "quickCheck" });
  });

  it("starts a plan not started yet on its first step", () => {
    expect(describeContinue({ ...day("available"), dayNumber: 1 }, { planReady: true })).toEqual({
      label: "Start Day 1",
      waiting: false,
      opens: "read",
    });
  });

  it("reviews a finished day from its start", () => {
    expect(describeContinue(day("completed"), { planReady: false })).toEqual({
      label: "Review Day 3",
      waiting: false,
      opens: "read",
    });
  });

  it("waits on a day not open yet, saying when it opens", () => {
    expect(
      describeContinue(day("locked", [], { scheduledOn: "2026-11-05" }), { planReady: false }),
    ).toEqual({ label: "Opens Nov 5", waiting: true, opens: null });
  });

  it("waits plainly when a locked day has no date yet", () => {
    expect(describeContinue(day("locked"), { planReady: false })).toEqual({
      label: "Not open yet",
      waiting: true,
      opens: null,
    });
  });
});

describe("getReadingTaste", () => {
  it("is the reading's first section heading", () => {
    expect(
      getReadingTaste([
        { heading: "Grace comes first", content: "Before you did anything. Then more." },
      ]),
    ).toBe("Grace comes first");
  });

  it("is its first sentence when the reading has no headings", () => {
    expect(
      getReadingTaste([{ heading: null, content: "Before you did anything. Then more." }]),
    ).toBe("Before you did anything.");
  });
});

describe("settleStageFit", () => {
  // Five stages; room for roomy's five (5 × 76 = 380) with 18pt spare.
  const room = { page: 580, fullBlock: 150, block: 150, count: 5, gap: 32 };

  it("takes the roomiest fit whose stages fit, sharing what's spare", () => {
    expect(settleStageFit(room)).toEqual({ fit: "roomy", extra: 3.6, scrolls: false });
  });

  it("counts the lines that wrap at a fit, measured there, so the last stage is never pushed off", () => {
    // Two stages' lines wrap at roomy: 10pt over its 76 each, 20pt more than the room has.
    const measured = new Map([["roomy", [60, 86, 60, 86, 60]]] as const);

    expect(settleStageFit({ ...room, measured }).fit).toBe("regular");
  });

  it("stays down once a fit's wraps are measured, though the smaller fit doesn't wrap", () => {
    const measured = new Map([
      ["roomy", [60, 86, 60, 86, 60]],
      ["regular", [58, 58, 58, 58, 58]],
    ] as const);

    expect(settleStageFit({ ...room, measured }).fit).toBe("regular");
  });

  it("scrolls when even compact's wrapped stages can't fit", () => {
    const tight = { ...room, page: 470 };
    const measured = new Map([["compact", [56, 78, 78, 78, 56]]] as const);

    expect(settleStageFit({ ...tight, measured })).toMatchObject({
      fit: "compact",
      scrolls: true,
    });
  });
});
