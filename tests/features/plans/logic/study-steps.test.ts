import {
  STUDY_STEPS,
  STUDY_STEP_COUNT,
  fromPageIndex,
  getNextStudyAction,
  getPreviousStudyAction,
  getStudyPages,
  isLastStudyPage,
  completedOnLanding,
  describeUnfinished,
  findNextStep,
  isReflectAnswered,
  isStudyDone,
  stepsLeftToUnlock,
  toPageIndex,
} from "@/features/plans/logic/study-steps";

describe("STUDY_STEPS", () => {
  it("runs Devotion, Scripture, Reflect, Pray in that order", () => {
    expect(STUDY_STEPS.map((step) => step.label)).toEqual([
      "Devotion",
      "Scripture",
      "Reflect",
      "Pray",
    ]);
  });

  it("anchors the first two labels left and the last two right", () => {
    expect(STUDY_STEPS.map((step) => step.labelAlign)).toEqual(["left", "left", "right", "right"]);
  });

  it("counts four steps", () => {
    expect(STUDY_STEP_COUNT).toBe(4);
  });
});

// A day with one passage and two reflection questions: Read, Scripture, two Reflect pages, Pray.
const PAGES = getStudyPages(2, 1);

describe("getStudyPages", () => {
  it("gives Reflect a page per question, and every other step one", () => {
    expect(getStudyPages(2, 1)).toEqual([1, 1, 2, 1]);
  });

  it("keeps a page for Reflect with no questions", () => {
    expect(getStudyPages(0, 1)).toEqual([1, 1, 1, 1]);
  });

  it("gives Scripture a page per passage the day reads", () => {
    expect(getStudyPages(2, 3)).toEqual([1, 3, 2, 1]);
  });

  it("keeps a page for Scripture with no passages", () => {
    expect(getStudyPages(2, 0)).toEqual([1, 1, 2, 1]);
  });
});

describe("isLastStudyPage", () => {
  it("is true only on Pray's last page", () => {
    expect(isLastStudyPage({ step: 3, page: 0 }, PAGES)).toBe(true);
    expect(isLastStudyPage({ step: 2, page: 1 }, PAGES)).toBe(false);
  });
});

describe("getNextStudyAction", () => {
  it("turns to the next page within a step", () => {
    expect(getNextStudyAction({ step: 2, page: 0 }, PAGES)).toEqual({
      type: "move",
      to: { step: 2, page: 1 },
    });
  });

  it("moves to the next step's first page from a step's last", () => {
    expect(getNextStudyAction({ step: 2, page: 1 }, PAGES)).toEqual({
      type: "move",
      to: { step: 3, page: 0 },
    });
  });

  it("finishes the day from the last page of the last step", () => {
    expect(getNextStudyAction({ step: 3, page: 0 }, PAGES)).toEqual({ type: "finish" });
  });
});

describe("getPreviousStudyAction", () => {
  it("exits the flow from the very first page", () => {
    expect(getPreviousStudyAction({ step: 0, page: 0 }, PAGES)).toEqual({ type: "exit" });
  });

  it("turns back a page within a step", () => {
    expect(getPreviousStudyAction({ step: 2, page: 1 }, PAGES)).toEqual({
      type: "move",
      to: { step: 2, page: 0 },
    });
  });

  it("moves back to the previous step's last page", () => {
    expect(getPreviousStudyAction({ step: 3, page: 0 }, PAGES)).toEqual({
      type: "move",
      to: { step: 2, page: 1 },
    });
  });
});

describe("page indexes", () => {
  it("counts every page before a position, across steps", () => {
    expect(toPageIndex({ step: 3, page: 0 }, PAGES)).toBe(4);
  });

  it("turns a page index back into its step and page", () => {
    expect(fromPageIndex(3, PAGES)).toEqual({ step: 2, page: 1 });
  });

  it("clamps an index past the end to the last page", () => {
    expect(fromPageIndex(9, PAGES)).toEqual({ step: 3, page: 0 });
  });
});

describe("isReflectAnswered", () => {
  it("is done once every question has an answer — Next not needed", () => {
    expect(isReflectAnswered(["read", "scripture"], ["Mercy first.", "Call my brother."])).toBe(
      true,
    );
  });

  it("is not done while a question is still blank", () => {
    expect(isReflectAnswered(["read", "scripture"], ["Mercy first.", "  "])).toBe(false);
  });

  it("is done whatever else is, since steps are recorded in any order", () => {
    expect(isReflectAnswered([], ["Mercy first.", "Call my brother."])).toBe(true);
  });

  it("is not done again once Reflect is recorded", () => {
    expect(isReflectAnswered(["read", "scripture", "reflect"], ["Mercy first.", "Again."])).toBe(
      false,
    );
  });

  it("is not done on a day with no questions", () => {
    expect(isReflectAnswered(["read", "scripture"], [])).toBe(false);
  });
});

describe("isStudyDone", () => {
  it("is done with Devotion, Scripture and Pray — Reflect is optional", () => {
    expect(isStudyDone(["read", "scripture", "pray"])).toBe(true);
  });

  it("is not done while Scripture isn't", () => {
    expect(isStudyDone(["read", "reflect", "pray"])).toBe(false);
  });
});

describe("stepsLeftToUnlock", () => {
  it("names the required steps not done, in order, never Reflect", () => {
    expect(stepsLeftToUnlock(["scripture"])).toEqual(["Devotion", "Pray"]);
  });

  it("is none once the study's done", () => {
    expect(stepsLeftToUnlock(["read", "scripture", "pray"])).toEqual([]);
  });
});

describe("findNextStep", () => {
  it("is the first step not done", () => {
    expect(findNextStep(["read"])).toBe("scripture");
  });

  it("is an earlier step skipped, though a later one's done", () => {
    expect(findNextStep(["scripture", "pray"])).toBe("read");
  });

  it("is Reflect while it hasn't been passed", () => {
    expect(findNextStep(["read", "scripture"])).toBe("reflect");
  });

  it("passes over Reflect once Pray's done — it's optional", () => {
    expect(findNextStep(["read", "scripture", "pray"])).toBeNull();
  });
});

describe("completedOnLanding", () => {
  // Devotion, two passages, two questions, Pray: pages 0, 1–2, 3–4, 5.
  const pages = getStudyPages(2, 2);

  it("completes Devotion on landing on its page", () => {
    expect(completedOnLanding(0, pages, new Set([0]))).toBe("read");
  });

  it("completes Scripture only once every passage's page is landed on", () => {
    expect([
      completedOnLanding(1, pages, new Set([1])),
      completedOnLanding(1, pages, new Set([1, 2])),
    ]).toEqual([null, "scripture"]);
  });

  it("never completes Reflect by landing — only its answers do", () => {
    expect(completedOnLanding(2, pages, new Set([3, 4]))).toBeNull();
  });

  it("completes Pray on landing on its page", () => {
    expect(completedOnLanding(3, pages, new Set([5]))).toBe("pray");
  });
});

describe("describeUnfinished", () => {
  it("names the required steps still to open, to finish the day", () => {
    expect(describeUnfinished(["pray"])).toBe("Open Devotion and Scripture to finish the day.");
  });

  it("says nothing once the study's done, Reflect or not", () => {
    expect(describeUnfinished(["read", "scripture", "pray"])).toBeNull();
  });
});
