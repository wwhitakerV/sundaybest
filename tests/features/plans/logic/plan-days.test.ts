import {
  describeContinue,
  describeDayMeta,
  describeHeaderTitle,
  describeOpens,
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

describe("describeHeaderTitle", () => {
  it("names the day the plan's on as today, Today in the accent", () => {
    expect(describeHeaderTitle(day("inProgress"), { today: true })).toEqual({
      title: "Day 3 · ",
      accent: "Today",
    });
  });

  it("says a finished day is done", () => {
    expect(describeHeaderTitle(day("completed"), { today: false })).toEqual({
      title: "Day 3 · Done",
      accent: null,
    });
  });

  it("says a day not open yet is locked", () => {
    expect(describeHeaderTitle(day("locked"), { today: false })).toEqual({
      title: "Day 3 · Locked",
      accent: null,
    });
  });

  it("gives any other day just its number", () => {
    expect(describeHeaderTitle(day("available"), { today: false })).toEqual({
      title: "Day 3",
      accent: null,
    });
  });
});

describe("describeOpens", () => {
  it("gives a locked day's date while it's still ahead", () => {
    expect(describeOpens({ dayNumber: 3, scheduledOn: "2026-11-05" }, "2026-11-01")).toBe("Nov 5");
  });

  it("waits on the day before once its date has come", () => {
    expect(describeOpens({ dayNumber: 3, scheduledOn: "2026-11-05" }, "2026-11-05")).toBe(
      "after Day 2",
    );
  });

  it("says nothing for a day with no date", () => {
    expect(describeOpens({ dayNumber: 3, scheduledOn: null }, "2026-11-05")).toBeNull();
  });
});

describe("describeDayMeta", () => {
  it("gives how long the day takes", () => {
    expect(describeDayMeta({ minutes: 11 })).toBe("11 MIN");
  });

  it("adds when a finished day was finished", () => {
    expect(describeDayMeta({ minutes: 11, finishedAt: "2026-11-03T08:00:00.000Z" })).toBe(
      "11 MIN · FINISHED NOV 3",
    );
  });
});

/** A day before the locked day's date, so it still opens on it. */
const TODAY = "2026-11-01";

describe("describeContinue", () => {
  it("continues an open day at the step waiting, naming it", () => {
    expect(
      describeContinue(day("inProgress", ["read", "scripture"]), {
        planReady: false,
        todayDate: TODAY,
      }),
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
        { planReady: false, todayDate: TODAY },
      ),
    ).toEqual({ label: "Continue · Quick Check", waiting: false, opens: "quickCheck" });
  });

  it("starts a plan not started yet on its first step", () => {
    expect(
      describeContinue(
        { ...day("available"), dayNumber: 1 },
        { planReady: true, todayDate: TODAY },
      ),
    ).toEqual({
      label: "Start Day 1",
      waiting: false,
      opens: "read",
    });
  });

  it("reviews a finished day from its start", () => {
    expect(describeContinue(day("completed"), { planReady: false, todayDate: TODAY })).toEqual({
      label: "Review Day 3",
      waiting: false,
      opens: "read",
    });
  });

  it("waits on a day not open yet, saying when it opens", () => {
    expect(
      describeContinue(day("locked", [], { scheduledOn: "2026-11-05" }), {
        planReady: false,
        todayDate: TODAY,
      }),
    ).toEqual({ label: "Opens Nov 5", waiting: true, opens: null });
  });

  it("waits plainly when a locked day has no date yet", () => {
    expect(describeContinue(day("locked"), { planReady: false, todayDate: TODAY })).toEqual({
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
