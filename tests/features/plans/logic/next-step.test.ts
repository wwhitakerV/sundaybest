import { nextStepOf } from "@/features/plans/logic/next-step";
import { aPlan } from "../../../factories/api-plans";

/** The plan's one day, with these steps done and its Quick Check as given. */
function dayWith(completedSteps: string[], quizStatus: "notStarted" | "completed" = "notStarted") {
  const day = aPlan({ lengthDays: 1 }).days[0]!;
  return {
    ...day,
    progress: {
      ...day.progress,
      completedSteps: completedSteps as typeof day.progress.completedSteps,
    },
    quickCheck: day.quickCheck && { ...day.quickCheck, status: quizStatus },
  };
}

describe("nextStepOf", () => {
  it("goes on with an earlier step skipped, though a later one's done", () => {
    expect(nextStepOf(dayWith(["scripture", "pray"]))).toBe("read");
  });

  it("goes on to the Quick Check with Reflect left undone once Pray's done", () => {
    expect(nextStepOf(dayWith(["read", "scripture", "pray"]))).toBe("quickCheck");
  });

  it("has nothing left once the Quick Check's taken", () => {
    expect(nextStepOf(dayWith(["read", "scripture", "pray"], "completed"))).toBeNull();
  });
});
