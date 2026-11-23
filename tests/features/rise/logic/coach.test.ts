import type * as RiseDay from "@/entities/rise/logic/rise-day";

// The entity's index loads its board, which Jest can't: the coach needs only its formatting.
jest.mock("@/entities/rise", () =>
  jest.requireActual<typeof RiseDay>("@/entities/rise/logic/rise-day"),
);

import {
  COACH,
  COACH_START,
  coachBoard,
  coachCopy,
  coachReducer,
  practiceOutcome,
  type CoachState,
} from "@/features/rise/logic/coach";

const at = (step: CoachState["step"], more: Partial<CoachState> = {}): CoachState => ({
  ...COACH_START,
  step,
  ...more,
});
const pairs = [
  {
    question: "Which is a fruit?",
    answers: ["Apple", "Brick"] as [string, string],
    right: 0 as const,
  },
  {
    question: "Which is frozen water?",
    answers: ["Ice", "Steam"] as [string, string],
    right: 0 as const,
  },
];

describe("coachReducer", () => {
  it("starts with the pair rising", () => {
    expect(COACH_START).toEqual({ step: "rising", nudge: null, spareMs: null, alone: null });
  });

  it("freezes for the move when the board reaches its hold", () => {
    expect(coachReducer(at("rising"), { type: "held", spareMs: 0 }).step).toBe("paint");
  });

  it("nudges a tap: it won't count", () => {
    expect(coachReducer(at("paint"), { type: "short" })).toEqual(at("paint", { nudge: "tap" }));
  });

  it("nudges painting the right one: paint the other", () => {
    expect(coachReducer(at("paint"), { type: "marked", side: "right" })).toEqual(
      at("paint", { nudge: "right" }),
    );
  });

  it("plays on once the wrong one's painted", () => {
    expect(coachReducer(at("paint", { nudge: "tap" }), { type: "marked", side: "wrong" })).toEqual(
      at("go"),
    );
  });

  it("plays on early if the wrong one's painted before the freeze", () => {
    expect(coachReducer(at("rising"), { type: "marked", side: "wrong" }).step).toBe("go");
  });

  it("freezes again if the mark's moved to the right one on the way up", () => {
    expect(coachReducer(at("go"), { type: "marked", side: "right" })).toEqual(
      at("paint", { nudge: "right" }),
    );
    expect(coachReducer(at("rising"), { type: "marked", side: "right" })).toEqual(
      at("paint", { nudge: "right" }),
    );
  });

  it("freezes on the save, with the time kept", () => {
    expect(coachReducer(at("go"), { type: "held", spareMs: 3000 })).toEqual(
      at("saved", { spareMs: 3000 }),
    );
  });

  it("lets the second pair go unaided when asked", () => {
    const saved = at("saved", { spareMs: 3000 });
    expect(coachReducer(saved, { type: "continue" })).toEqual(at("alone", { spareMs: 3000 }));
  });

  it("is ready once the practice is over, knowing how the second went", () => {
    expect(coachReducer(at("alone"), { type: "over", outcome: "missed" })).toEqual(
      at("ready", { alone: "missed" }),
    );
  });

  it("ignores what doesn't belong to the step it's on", () => {
    const paint = at("paint");
    expect(coachReducer(paint, { type: "continue" })).toBe(paint);
    expect(coachReducer(paint, { type: "over", outcome: "right" })).toBe(paint);
    const alone = at("alone");
    expect(coachReducer(alone, { type: "short" })).toBe(alone);
    expect(coachReducer(alone, { type: "marked", side: "right" })).toBe(alone);
    expect(coachReducer(alone, { type: "held", spareMs: 0 })).toBe(alone);
    const ready = at("ready", { alone: "right" });
    expect(coachReducer(ready, { type: "marked", side: "wrong" })).toBe(ready);
  });

  it("stays put on a repeated mark", () => {
    const go = at("go");
    expect(coachReducer(go, { type: "marked", side: "wrong" })).toBe(go);
  });
});

describe("coachBoard", () => {
  const timing = { riseMs: 5000, paintAt: 2600 };

  it("runs the first pair up to the freeze", () => {
    expect(coachBoard("rising", timing)).toEqual({ frozen: false, holdAt: 2600 });
  });

  it("holds still while the move's waited for, and on the save", () => {
    expect(coachBoard("paint", timing)).toEqual({ frozen: true, holdAt: -1 });
    expect(coachBoard("saved", timing)).toEqual({ frozen: true, holdAt: -1 });
  });

  it("runs on to just past the line, to see the save", () => {
    expect(coachBoard("go", timing)).toEqual({ frozen: false, holdAt: 5000 + COACH.savedHoldMs });
  });

  it("runs freely on its own after", () => {
    expect(coachBoard("alone", timing)).toEqual({ frozen: false, holdAt: -1 });
    expect(coachBoard("ready", timing)).toEqual({ frozen: false, holdAt: -1 });
  });
});

describe("practiceOutcome", () => {
  it("is right when the wrong one was painted", () => {
    expect(practiceOutcome(1, 0)).toBe("right");
  });

  it("is wrong when the right one was painted", () => {
    expect(practiceOutcome(0, 0)).toBe("wrong");
  });

  it("is missed when nothing was", () => {
    expect(practiceOutcome(-1, 0)).toBe("missed");
    expect(practiceOutcome(undefined, 0)).toBe("missed");
  });
});

describe("coachCopy", () => {
  it("says nothing while the pair rises, or on its own", () => {
    expect(coachCopy(at("rising"), pairs)).toBeNull();
    expect(coachCopy(at("go"), pairs)).toBeNull();
    expect(coachCopy(at("alone"), pairs)).toBeNull();
  });

  it("names the wrong answer and the move at the freeze", () => {
    expect(coachCopy(at("paint"), pairs)).toEqual({
      title: "Brick is the wrong one.",
      detail: "Drag your finger across it, before the line.",
      action: null,
    });
  });

  it("says a tap won't count", () => {
    expect(coachCopy(at("paint", { nudge: "tap" }), pairs)?.title).toBe(
      "Draw across it. A tap won't count.",
    );
  });

  it("says the right one was painted", () => {
    expect(coachCopy(at("paint", { nudge: "right" }), pairs)?.title).toBe(
      "Apple is the right one. Let it rise.",
    );
  });

  it("tells the save with the time kept, and offers one alone", () => {
    expect(coachCopy(at("saved", { spareMs: 3000 }), pairs)).toEqual({
      title: "Apple rose with +3.0s to spare.",
      detail: "The quicker you paint, the more time you keep. Now one on your own.",
      action: "Try one on your own",
    });
  });

  it("is ready, whatever the second did, saying what went wrong if it did", () => {
    expect(coachCopy(at("ready", { alone: "right" }), pairs)?.title).toBe("You're ready.");
    expect(coachCopy(at("ready", { alone: "right" }), pairs)?.action).toBe("Play today's six");
    expect(coachCopy(at("ready", { alone: "wrong" }), pairs)?.detail).toMatch(/Ice was the right/);
    expect(coachCopy(at("ready", { alone: "missed" }), pairs)?.detail).toMatch(/before they reach/);
  });

  it("leads back to today's result when today's already played", () => {
    expect(coachCopy(at("ready", { alone: "right" }), pairs, true)?.action).toBe("See your result");
  });
});
