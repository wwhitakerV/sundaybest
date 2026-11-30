import {
  describeDayHead,
  dockAction,
  takenDays,
} from "@/features/progress/logic/quick-check-review-page";
import { aRecalledQuickCheck } from "@tests/factories/api-lists";

const PEACE = "plan-peace";
const HOPE = "plan-hope";

/** Peace with God: days 1 and 3 taken; Hope: day 2, the newest of all. */
const QUICK_CHECKS = [
  aRecalledQuickCheck({
    quizId: "quiz-p1",
    planId: PEACE,
    planTitle: "Peace with God",
    dayNumber: 1,
    reference: "Romans 5:1-5",
    completedAt: "2026-09-18T12:00:00.000Z",
  }),
  aRecalledQuickCheck({
    quizId: "quiz-p3",
    planId: PEACE,
    planTitle: "Peace with God",
    dayNumber: 3,
    reference: "Romans 5:12-21",
    completedAt: "2026-09-20T12:00:00.000Z",
  }),
  aRecalledQuickCheck({
    quizId: "quiz-h2",
    planId: HOPE,
    planTitle: "Living Hope",
    thumbnailUrl: "https://example.com/hope.jpg",
    dayNumber: 2,
    reference: "1 Peter 1:3-9",
    completedAt: "2026-09-25T12:00:00.000Z",
  }),
];

describe("takenDays", () => {
  it("finds each taken day of a plan, with its Quick Check", () => {
    const taken = takenDays(QUICK_CHECKS, PEACE);
    expect([...taken.keys()].sort()).toEqual([1, 3]);
    expect(taken.get(3)).toEqual({ quizId: "quiz-p3" });
  });
});

describe("describeDayHead", () => {
  it("labels the day with its passage, in capitals, over its title", () => {
    expect(
      describeDayHead({ dayNumber: 3, title: "Access by grace", reference: "Romans 5:1–5" }),
    ).toEqual({ label: "DAY 3 · ROMANS 5:1–5", title: "Access by grace" });
  });
});

describe("dockAction", () => {
  it("offers to retake a day taken", () => {
    expect(dockAction("finished", 3)).toEqual({ kind: "retake", label: "Retake Day 3" });
  });

  it("offers to go on with a day being taken again", () => {
    expect(dockAction("partway", 3)).toEqual({ kind: "continue", label: "Continue Day 3" });
  });

  it("offers to open a day not taken yet", () => {
    expect(dockAction("untaken", 5)).toEqual({ kind: "open", label: "Open Day 5" });
  });
});
