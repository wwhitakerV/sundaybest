import type * as RiseDay from "@/entities/rise/logic/rise-day";

// The entity's index loads its board, which Jest can't: the coach needs only its formatting.
jest.mock("@/entities/rise", () =>
  jest.requireActual<typeof RiseDay>("@/entities/rise/logic/rise-day"),
);

import {
  COACH,
  COACH_START,
  coachBoard,
  coachReducer,
  practiceOutcome,
  type CoachState,
} from "@/features/rise/logic/coach";
import { coachCopy } from "@/features/rise/logic/coach-copy";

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
  {
    question: "Which is a colour?",
    answers: ["Green", "Spoon"] as [string, string],
    right: 0 as const,
  },
];

describe("coachReducer: the first pair, marked rightly", () => {
  it("starts with the pair rising", () => {
    expect(COACH_START).toEqual({ step: "rising", nudge: null, spareMs: null, alone: null });
  });

  it("freezes for the move when the board reaches its hold", () => {
    expect(coachReducer(at("rising"), { type: "held", spareMs: 0 }).step).toBe("paint");
  });

  it("nudges a tap: it won't count", () => {
    expect(coachReducer(at("paint"), { type: "short" })).toEqual(at("paint", { nudge: "tap" }));
  });

  it("nudges marking the right one: mark the other", () => {
    expect(coachReducer(at("paint"), { type: "marked", pair: 0, side: "right" })).toEqual(
      at("paint", { nudge: "right" }),
    );
  });

  it("plays on once the wrong one's marked, even before the freeze", () => {
    expect(
      coachReducer(at("paint", { nudge: "tap" }), { type: "marked", pair: 0, side: "wrong" }),
    ).toEqual(at("go"));
    expect(coachReducer(at("rising"), { type: "marked", pair: 0, side: "wrong" }).step).toBe("go");
  });

  it("freezes again if the mark's moved to the right one on the way up", () => {
    expect(coachReducer(at("go"), { type: "marked", pair: 0, side: "right" })).toEqual(
      at("paint", { nudge: "right" }),
    );
  });

  it("freezes on the save, with the time kept", () => {
    expect(coachReducer(at("go"), { type: "held", spareMs: 3000 })).toEqual(
      at("saved", { spareMs: 3000 }),
    );
  });
});

describe("coachReducer: the second pair, a wrong pick on purpose", () => {
  it("rises on from the save when asked", () => {
    const saved = at("saved", { spareMs: 3000 });
    expect(coachReducer(saved, { type: "continue" })).toEqual(at("next", { spareMs: 3000 }));
  });

  it("freezes for the pick at its hold", () => {
    expect(coachReducer(at("next"), { type: "held", spareMs: 0 }).step).toBe("pick");
  });

  it("plays on once the right answer's marked — the pick that lets the wrong one through", () => {
    expect(coachReducer(at("pick"), { type: "marked", pair: 1, side: "right" })).toEqual(
      at("through"),
    );
  });

  it("nudges marking the wrong one this time, and a tap", () => {
    expect(coachReducer(at("pick"), { type: "marked", pair: 1, side: "wrong" })).toEqual(
      at("pick", { nudge: "wrong" }),
    );
    expect(coachReducer(at("pick"), { type: "short" })).toEqual(at("pick", { nudge: "tap" }));
  });

  it("freezes again if the mark's moved off the right answer on the way up", () => {
    expect(coachReducer(at("through"), { type: "marked", pair: 1, side: "wrong" })).toEqual(
      at("pick", { nudge: "wrong" }),
    );
  });

  it("freezes on the splat, then lets the last pair go unaided", () => {
    const splat = coachReducer(at("through"), { type: "held", spareMs: 0 });
    expect(splat.step).toBe("splat");
    expect(coachReducer(splat, { type: "continue" }).step).toBe("alone");
  });

  it("is ready once the practice is over, knowing how the last went", () => {
    expect(coachReducer(at("alone"), { type: "over", outcome: "missed" })).toEqual(
      at("ready", { alone: "missed" }),
    );
  });

  it("ignores what doesn't belong to the step it's on", () => {
    const paint = at("paint");
    expect(coachReducer(paint, { type: "continue" })).toBe(paint);
    expect(coachReducer(paint, { type: "marked", pair: 1, side: "right" })).toBe(paint);
    const pick = at("pick");
    expect(coachReducer(pick, { type: "marked", pair: 0, side: "wrong" })).toBe(pick);
    const alone = at("alone");
    expect(coachReducer(alone, { type: "short" })).toBe(alone);
    expect(coachReducer(alone, { type: "marked", pair: 2, side: "right" })).toBe(alone);
    expect(coachReducer(alone, { type: "held", spareMs: 0 })).toBe(alone);
  });

  it("stays put on a repeated mark", () => {
    const go = at("go");
    expect(coachReducer(go, { type: "marked", pair: 0, side: "wrong" })).toBe(go);
    const through = at("through");
    expect(coachReducer(through, { type: "marked", pair: 1, side: "right" })).toBe(through);
  });
});

describe("coachBoard", () => {
  const timing = { riseMs: 5000, paintAt: 2600 };

  it("runs each coached pair up to its freeze — the second a rise later", () => {
    expect(coachBoard("rising", timing)).toEqual({ frozen: false, holdAt: 2600 });
    expect(coachBoard("next", timing)).toEqual({ frozen: false, holdAt: 5000 + 2600 });
  });

  it("holds still while a move's waited for, on the save, and on the splat", () => {
    for (const step of ["paint", "saved", "pick", "splat"] as const) {
      expect(coachBoard(step, timing)).toEqual({ frozen: true, holdAt: -1 });
    }
  });

  it("runs on past the line to see the save, and the splat land", () => {
    expect(coachBoard("go", timing)).toEqual({ frozen: false, holdAt: 5000 + COACH.savedHoldMs });
    expect(coachBoard("through", timing)).toEqual({
      frozen: false,
      holdAt: 10000 + COACH.splatHoldMs,
    });
  });

  it("runs freely on its own after", () => {
    expect(coachBoard("alone", timing)).toEqual({ frozen: false, holdAt: -1 });
    expect(coachBoard("ready", timing)).toEqual({ frozen: false, holdAt: -1 });
  });
});

describe("practiceOutcome", () => {
  it("is right when the wrong one was marked, wrong when the right one was, missed when neither", () => {
    expect(practiceOutcome(1, 0)).toBe("right");
    expect(practiceOutcome(0, 0)).toBe("wrong");
    expect(practiceOutcome(-1, 0)).toBe("missed");
    expect(practiceOutcome(undefined, 0)).toBe("missed");
  });
});

describe("coachCopy", () => {
  it("says nothing while a pair rises, or on its own", () => {
    for (const step of ["rising", "go", "next", "through", "alone"] as const) {
      expect(coachCopy(at(step), pairs)).toBeNull();
    }
  });

  it("names the wrong answer and the move at the first freeze", () => {
    expect(coachCopy(at("paint"), pairs)).toEqual({
      title: "Brick is the wrong one.",
      detail: "Draw any mark on it, before the line.",
      action: null,
    });
    expect(coachCopy(at("paint", { nudge: "tap" }), pairs)?.title).toBe(
      "Draw across it. A tap won't count.",
    );
    expect(coachCopy(at("paint", { nudge: "right" }), pairs)?.title).toBe(
      "Apple is the correct one. Let it rise.",
    );
  });

  it("tells the save with the time kept, and moves on", () => {
    expect(coachCopy(at("saved", { spareMs: 3000 }), pairs)).toEqual({
      title: "Apple rose with +3.0s to spare.",
      detail: "The quicker you mark, the more time you keep.",
      action: "Next",
    });
  });

  it("asks for the wrong pick on purpose, naming the right answer to mark", () => {
    expect(coachCopy(at("pick"), pairs)).toEqual({
      title: "Now see a wrong pick.",
      detail: "Mark Ice this time, the correct answer, and watch.",
      action: null,
    });
    expect(coachCopy(at("pick", { nudge: "wrong" }), pairs)?.title).toBe("Mark Ice this time.");
  });

  it("says what the splat means: the more wrong, the harder the questions are to see", () => {
    expect(coachCopy(at("splat"), pairs)).toEqual({
      title: "Steam got through.",
      detail:
        "Its paint stays on the board. The more you get wrong, the harder the next questions are to see.",
      action: "Try one on your own",
    });
  });

  it("is ready, whatever the last did, saying what went wrong if it did", () => {
    expect(coachCopy(at("ready", { alone: "right" }), pairs)?.title).toBe("You're ready.");
    expect(coachCopy(at("ready", { alone: "right" }), pairs)?.action).toBe("Play today's six");
    expect(coachCopy(at("ready", { alone: "wrong" }), pairs)?.detail).toMatch(
      /Green was the correct/,
    );
    expect(coachCopy(at("ready", { alone: "missed" }), pairs)?.detail).toMatch(/before they reach/);
  });

  it("leads back to today's result when today's already played", () => {
    expect(coachCopy(at("ready", { alone: "right" }), pairs, true)?.action).toBe("See your result");
  });
});
