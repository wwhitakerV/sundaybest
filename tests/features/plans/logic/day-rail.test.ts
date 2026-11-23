import type { PlanDay } from "@/types/domain";
import {
  describeDaySteps,
  describeDayPills,
  describeQuickCheckStep,
  isDayToday,
} from "@/features/plans/logic/day-rail";

describe("isDayToday", () => {
  it("is the day the plan's on, open and not finished", () => {
    expect(isDayToday({ dayNumber: 2, status: "inProgress" }, 2)).toBe(true);
  });

  it("is no other day", () => {
    expect(isDayToday({ dayNumber: 3, status: "available" }, 2)).toBe(false);
  });

  it("is never a finished day, nor one not open yet", () => {
    expect(isDayToday({ dayNumber: 6, status: "completed" }, 6)).toBe(false);
    expect(isDayToday({ dayNumber: 3, status: "locked" }, 3)).toBe(false);
  });
});

describe("describeDayPills", () => {
  const days = [
    { dayNumber: 1, status: "completed", scheduledOn: "2026-11-01" },
    { dayNumber: 2, status: "inProgress", scheduledOn: "2026-11-02" },
    { dayNumber: 3, status: "locked", scheduledOn: "2026-11-03" },
  ] as const;
  const pills = describeDayPills(days, 2, "2026-11-02");

  it("always keeps seven slots, the week's", () => {
    expect(pills).toHaveLength(7);
  });

  it("leaves the slots past the plan's last day outside it", () => {
    expect(pills.map((pill) => pill.kind)).toEqual([
      "day",
      "day",
      "day",
      "outside",
      "outside",
      "outside",
      "outside",
    ]);
  });

  it("sets a finished day in ink, and the rest quieter", () => {
    expect(pills.slice(0, 3).map((pill) => pill.kind === "day" && pill.done)).toEqual([
      true,
      false,
      false,
    ]);
  });

  it("puts today's dot on the day the plan's on", () => {
    expect(pills.slice(0, 3).map((pill) => pill.kind === "day" && pill.today)).toEqual([
      false,
      true,
      false,
    ]);
  });

  it("tells VoiceOver each day of the plan, where it stands, and when a locked one opens", () => {
    expect(pills.slice(0, 3).map((pill) => pill.kind === "day" && pill.accessibilityLabel)).toEqual(
      ["Day 1 of 3, done", "Day 2 of 3, today", "Day 3 of 3, locked, opens Nov 3"],
    );
  });
});

describe("describeDaySteps", () => {
  const content = {
    reading: "Grace comes first",
    passages: ["Ephesians 2:8-9"],
    questionCount: 2,
    prayer: "Receiving grace",
  };
  const inProgress = { status: "inProgress" as const, completedSteps: ["read" as const] };

  it("lists a day's four steps in order, each with a taste of what it holds", () => {
    const steps = describeDaySteps(inProgress, content, { today: true });

    expect(steps.map(({ key, label, detail }) => [key, label, detail])).toEqual([
      ["read", "Devotion", "Grace comes first"],
      ["scripture", "Scripture", "Ephesians 2:8–9"],
      ["reflect", "Reflect", "Two questions to sit with"],
      ["pray", "Pray", "Receiving grace"],
    ]);
  });

  it("marks those done, the next to do on the day the plan's on, and the rest to come", () => {
    const steps = describeDaySteps(inProgress, content, { today: true });

    expect(steps.map(({ status }) => status)).toEqual(["done", "current", "upcoming", "upcoming"]);
  });

  it("passes over Reflect, left undone, once Pray's done — it's optional", () => {
    const steps = describeDaySteps(
      { status: "inProgress", completedSteps: ["read", "scripture", "pray"] },
      content,
      { today: true },
    );

    expect(steps.map(({ status }) => status)).toEqual(["done", "done", "upcoming", "done"]);
  });

  it("marks an earlier step skipped as the next, though a later one's done", () => {
    const steps = describeDaySteps(
      { status: "inProgress", completedSteps: ["scripture"] },
      content,
      { today: true },
    );

    expect(steps.map(({ status }) => status)).toEqual(["current", "done", "upcoming", "upcoming"]);
  });

  it("marks no step next on any other day", () => {
    const steps = describeDaySteps({ status: "available", completedSteps: [] }, content, {
      today: false,
    });

    expect(steps.map(({ status }) => status)).toEqual([
      "upcoming",
      "upcoming",
      "upcoming",
      "upcoming",
    ]);
  });

  it("locks every step of a locked day", () => {
    const steps = describeDaySteps({ status: "locked", completedSteps: [] }, content, {
      today: false,
    });

    expect(steps.every(({ status }) => status === "locked")).toBe(true);
  });

  it("opens every step of an open day — done, next, or to come", () => {
    const steps = describeDaySteps(inProgress, content, { today: true });

    expect(steps.every(({ opens }) => opens)).toBe(true);
  });

  it("opens no step of a locked day", () => {
    const steps = describeDaySteps({ status: "locked", completedSteps: [] }, content, {
      today: false,
    });

    expect(steps.some(({ opens }) => opens)).toBe(false);
  });

  it("tells VoiceOver each step's name, where it stands, and what it holds", () => {
    const [read, scripture] = describeDaySteps(inProgress, content, { today: true });

    expect(read?.accessibilityLabel).toBe("Devotion, done, Grace comes first");
    expect(scripture?.accessibilityLabel).toBe("Scripture, next, Ephesians 2:8–9");
  });

  it("names every passage the day reads when they fit one line", () => {
    const [, scripture] = describeDaySteps(
      inProgress,
      { ...content, passages: ["Ephesians 2:8-9", "Psalm 23:1-6"] },
      { today: true },
    );

    expect(scripture?.detail).toBe("Ephesians 2:8–9 · Psalm 23:1–6");
  });

  it("names the first passage and how many more when they wouldn't fit", () => {
    const [, scripture] = describeDaySteps(
      inProgress,
      { ...content, passages: ["Matthew 13:18-19", "Psalm 23:1-6", "Hebrews 12:1-2"] },
      { today: true },
    );

    expect(scripture?.detail).toBe("Matthew 13:18–19 and 2 more");
  });

  it("leaves out Reflect's line when the day asks no questions", () => {
    const [, , reflect] = describeDaySteps(
      inProgress,
      { ...content, questionCount: 0 },
      {
        today: true,
      },
    );

    expect(reflect?.detail).toBeNull();
  });
});

describe("describeQuickCheckStep", () => {
  const quiz = {
    id: "00000000-0000-4000-8000-000000000006",
    status: "notStarted" as const,
    questionCount: 3,
    answeredCount: 0,
    correctCount: 0,
  };
  /** A day whose four steps are all done — Pray among them — so its Quick Check is open. */
  const prayed: Pick<PlanDay, "status" | "completedSteps"> = {
    status: "completed",
    completedSteps: ["read", "scripture", "reflect", "pray"],
  };
  /** A day part-way through, before Pray. */
  const underWay: Pick<PlanDay, "status" | "completedSteps"> = {
    status: "inProgress",
    completedSteps: ["read"],
  };

  it("has none for a day without a Quick Check", () => {
    expect(describeQuickCheckStep(prayed, null)).toBeNull();
  });

  it("waits for the day's steps, but opens — to its launch, locked until they're done", () => {
    const step = describeQuickCheckStep(underWay, quiz);

    expect(step).toMatchObject({
      key: "quickCheck",
      status: "waiting",
      detail: "3 questions",
      opens: true,
    });
  });

  it("tells VoiceOver a waiting Quick Check starts after Pray", () => {
    expect(describeQuickCheckStep(underWay, quiz)?.accessibilityLabel).toContain(
      "starts after Pray",
    );
  });

  it("is next, once the day's done, with how many questions it asks", () => {
    expect(describeQuickCheckStep(prayed, quiz)).toMatchObject({
      status: "current",
      detail: "3 questions",
      opens: true,
    });
  });

  it("waits, though Pray's done, while Scripture isn't", () => {
    const skipped: Pick<PlanDay, "status" | "completedSteps"> = {
      status: "inProgress",
      completedSteps: ["read", "pray"],
    };

    expect(describeQuickCheckStep(skipped, quiz)).toMatchObject({ status: "waiting", opens: true });
  });

  it("is next with Reflect left undone — it's optional", () => {
    const reflectSkipped: Pick<PlanDay, "status" | "completedSteps"> = {
      status: "inProgress",
      completedSteps: ["read", "scripture", "pray"],
    };

    expect(describeQuickCheckStep(reflectSkipped, quiz)).toMatchObject({ status: "current" });
  });

  it("is next, half-way, with how many are answered", () => {
    expect(
      describeQuickCheckStep(prayed, { ...quiz, status: "inProgress", answeredCount: 1 }),
    ).toMatchObject({ status: "current", detail: "1 of 3 answered" });
  });

  it("is done once taken, with how many were right", () => {
    expect(
      describeQuickCheckStep(prayed, {
        ...quiz,
        status: "completed",
        answeredCount: 3,
        correctCount: 2,
      }),
    ).toMatchObject({ status: "done", detail: "2 of 3 correct", opens: true });
  });

  it("is locked on a locked day", () => {
    expect(describeQuickCheckStep({ status: "locked", completedSteps: [] }, quiz)).toMatchObject({
      status: "locked",
      detail: "3 questions",
      opens: false,
    });
  });

  it("tells VoiceOver where it stands", () => {
    expect(describeQuickCheckStep(underWay, quiz)?.accessibilityLabel).toBe(
      "Quick Check, starts after Pray, 3 questions",
    );
  });
});
