import {
  parsePlanPlanetSnapshot,
  planDone,
  planInscriptionTexts,
  planSculpture,
  planSculptureBefore,
  planSculptureProgress,
  type PlanSculptureDay,
} from "@/entities/sculpture/logic/plan-sculpture";

function day(overrides: Partial<PlanSculptureDay> = {}): PlanSculptureDay {
  return {
    day: 1,
    done: [],
    hasQuickCheck: false,
    title: "The Weight of Waiting Well",
    references: ["Romans 8:18–25"],
    reflections: [],
    ...overrides,
  };
}

const PLAN = { planId: "plan-1", createdAt: "2026-11-01T00:00:00.000Z", lengthDays: 2 };

describe("planSculptureProgress", () => {
  it("grows each day by the steps finished on it", () => {
    const days = [day({ done: ["read", "pray"] }), day({ day: 2, done: ["quickCheck"] })];
    expect(planSculptureProgress(days)).toEqual({ 1: ["read", "pray"], 2: ["quickCheck"] });
  });
});

describe("planInscriptionTexts", () => {
  it("writes a day's references and its title", () => {
    expect(planInscriptionTexts([day()])[1]).toEqual({
      scripture: ["Romans 8:18–25"],
      pray: "The Weight of Waiting Well",
    });
  });

  it("writes a day's reflection in its title's place, once there is one", () => {
    expect(planInscriptionTexts([day({ reflections: ["Waiting is the work."] })])[1]).toEqual({
      scripture: ["Romans 8:18–25"],
      reflect: ["Waiting is the work."],
    });
  });

  it("leaves out a reflection that's only blank", () => {
    expect(planInscriptionTexts([day({ reflections: ["  "] })])[1]?.pray).toBe(
      "The Weight of Waiting Well",
    );
  });
});

describe("planDone", () => {
  it("counts each day equally, and each of its steps equally within it", () => {
    const days = [
      day({ done: ["read", "scripture", "reflect", "pray"] }),
      day({ day: 2, done: ["read"], hasQuickCheck: true }),
    ];
    expect(planDone(days, false)).toBeCloseTo((1 + 1 / 5) / 2);
  });

  it("is whole once the plan is finished, though Reflect was passed over", () => {
    expect(planDone([day({ done: ["read", "scripture", "pray"] })], true)).toBe(1);
  });

  it("is nothing for a plan with no days", () => {
    expect(planDone([], false)).toBe(0);
  });
});

describe("planSculpture", () => {
  const half = [day({ done: ["read", "scripture", "reflect", "pray"] }), day({ day: 2 })];
  const whole = [half[0] ?? day(), day({ day: 2, done: ["read", "scripture", "reflect", "pray"] })];

  it("shows a plan first seen as it stands, with nothing to play", () => {
    const shown = planSculpture({ ...PLAN, days: half, completed: false });
    expect(shown.grownFrom).toBeUndefined();
    expect(shown.crackedFrom).toBeUndefined();
    expect(shown.openedFrom).toBeUndefined();
  });

  it("grows from how it was last seen", () => {
    const seen = planSculpture({ ...PLAN, days: [day(), day({ day: 2 })], completed: false }).now;
    const shown = planSculpture({ ...PLAN, days: half, completed: false, seen });
    expect(shown.grownFrom).toEqual([]);
    expect(shown.parts.length).toBeGreaterThan(0);
  });

  it("lights its edge on from as far as it was done when last seen", () => {
    const seen = planSculpture({ ...PLAN, days: [day(), day({ day: 2 })], completed: false }).now;
    const shown = planSculpture({ ...PLAN, days: half, completed: false, seen });
    expect([shown.litFrom, shown.lit]).toEqual([seen.done, shown.now.done]);
  });

  it("lights nothing afresh when it's done no more than when last seen", () => {
    const seen = planSculpture({ ...PLAN, days: half, completed: false }).now;
    const shown = planSculpture({ ...PLAN, days: half, completed: false, seen });
    expect(shown.litFrom).toBeUndefined();
  });

  it("breaks open when it's finished since it was last seen", () => {
    const seen = planSculpture({ ...PLAN, days: half, completed: false }).now;
    const shown = planSculpture({ ...PLAN, days: whole, completed: true, seen });
    expect([shown.openedFrom, shown.opened]).toEqual([0, 1]);
  });

  it("holds the shell whole when asked, cracked as far as it goes", () => {
    const shown = planSculpture({ ...PLAN, days: whole, completed: true, holdOpen: true });
    expect([shown.opened, shown.cracked]).toEqual([0, 1]);
  });

  it("records what it shows, to grow from next time", () => {
    const shown = planSculpture({ ...PLAN, days: whole, completed: true });
    expect(shown.now).toEqual({ progress: planSculptureProgress(whole), done: 1, opened: 1 });
  });
});

describe("planSculptureBefore", () => {
  it("is the plan as it was before its latest step", () => {
    const days = [day({ done: ["read", "scripture"] }), day({ day: 2, done: ["read"] })];
    expect(planSculptureBefore({ ...PLAN, days, completed: false })?.progress).toEqual({
      1: ["read", "scripture"],
      2: [],
    });
  });

  it("is a finished plan with its shell still whole", () => {
    const days = [day({ done: ["read", "scripture", "pray"] })];
    expect(planSculptureBefore({ ...PLAN, days, completed: true })).toMatchObject({
      done: 1,
      opened: 0,
    });
  });

  it("is nothing for a plan with no step done: there's nothing to play", () => {
    expect(planSculptureBefore({ ...PLAN, days: [day()], completed: false })).toBeNull();
  });
});

describe("parsePlanPlanetSnapshot", () => {
  it("reads back a planet as it was remembered", () => {
    const days = [day({ done: ["read", "scripture"] }), day({ day: 2 })];
    const now = planSculpture({ ...PLAN, days, completed: false }).now;
    expect(parsePlanPlanetSnapshot(JSON.parse(JSON.stringify(now)))).toEqual(now);
  });

  it("reads nothing from what isn't a remembered planet", () => {
    expect(parsePlanPlanetSnapshot({ done: "lots" })).toBeNull();
  });
});
