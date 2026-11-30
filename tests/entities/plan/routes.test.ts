import {
  HOME_HREF,
  NEW_PLAN_HREF,
  dayCompleteHref,
  opensAtItsFinish,
  studyOpensAtItsFinish,
  parsePlanParams,
  parseStudyParams,
  planOverviewHref,
  quickCheckHref,
  quickCheckReviewHref,
  reflectionHref,
  wordBookHref,
  parseWordBookParams,
  parseReflectionParams,
  studyHref,
  planPageHref,
} from "@/entities/plan/routes";

describe("plan routes", () => {
  it("leads to the Home tab, and to New Plan's first step", () => {
    expect(HOME_HREF).toBe("/(tabs)/home");
    expect(NEW_PLAN_HREF).toBe("/(plan-creation)/paste-sermon");
  });

  it("builds the plan overview route", () => {
    expect(planOverviewHref("plan-a")).toEqual({
      pathname: "/(tabs)/plans/[planId]",
      params: { planId: "plan-a" },
    });
  });

  it("builds the study route with the day as a string", () => {
    expect(studyHref("plan-a", 2)).toEqual({
      pathname: "/study/[planId]",
      params: { planId: "plan-a", day: "2" },
    });
  });

  it("passes a day that is already a string through unchanged", () => {
    expect(dayCompleteHref("plan-a", "3").params.day).toBe("3");
  });

  it("builds the day-complete route", () => {
    expect(dayCompleteHref("plan-a", 1).pathname).toBe("/study/[planId]/day-complete");
  });

  it("builds the quick-check route", () => {
    expect(quickCheckHref("plan-a", 1)).toEqual({
      pathname: "/study/[planId]/quick-check",
      params: { planId: "plan-a", day: "1" },
    });
  });
});

describe("opensAtItsFinish", () => {
  it("is true for an overview asked to open its plan's finish on arrival", () => {
    expect(opensAtItsFinish({ planId: "plan-a", finish: "1" })).toBe(true);
  });

  it.each([
    ["not asked", { planId: "plan-a" }],
    ["asked with anything else", { planId: "plan-a", finish: "yes" }],
    ["not a params object", null],
  ])("is false when %s", (_case, params) => {
    expect(opensAtItsFinish(params)).toBe(false);
  });
});

describe("parsePlanParams", () => {
  it("refuses a planId longer than any plan's ID could be", () => {
    expect(parsePlanParams({ planId: "p".repeat(65) })).toBeNull();
    expect(parsePlanParams({ planId: "p".repeat(64) })).toEqual({ planId: "p".repeat(64) });
  });

  it("returns the planId from a params object", () => {
    expect(parsePlanParams({ planId: "plan-a" })).toEqual({ planId: "plan-a" });
  });

  it("allows extra keys and drops them from the result", () => {
    expect(parsePlanParams({ planId: "plan-a", day: "2" })).toEqual({ planId: "plan-a" });
  });

  it.each([
    ["missing", {}],
    ["empty", { planId: "" }],
    ["an array", { planId: ["plan-a"] }],
    ["a number", { planId: 4 }],
    ["undefined", undefined],
    ["null", null],
    ["a string", "plan-a"],
  ])("is null when planId is %s", (_name, params) => {
    expect(parsePlanParams(params)).toBeNull();
  });
});

describe("parseStudyParams", () => {
  it("refuses a day of more than three digits — no plan runs that long", () => {
    expect(parseStudyParams({ planId: "plan-1", day: "1000" })).toBeNull();
    expect(parseStudyParams({ planId: "plan-1", day: "99999999999999999999" })).toBeNull();
    expect(parseStudyParams({ planId: "plan-1", day: "999" })).toEqual({
      planId: "plan-1",
      dayNumber: 999,
    });
  });

  it("returns the planId and the day as a number", () => {
    expect(parseStudyParams({ planId: "plan-a", day: "2" })).toEqual({
      planId: "plan-a",
      dayNumber: 2,
    });
  });

  it("accepts a multi-digit day", () => {
    expect(parseStudyParams({ planId: "plan-a", day: "14" })?.dayNumber).toBe(14);
  });

  it.each(["0", "-1", "1.5", "abc", ""])("is null for the day %j", (day) => {
    expect(parseStudyParams({ planId: "plan-a", day })).toBeNull();
  });

  it("is null when the day is missing", () => {
    expect(parseStudyParams({ planId: "plan-a" })).toBeNull();
  });

  it("is null when the day is an array", () => {
    expect(parseStudyParams({ planId: "plan-a", day: ["2"] })).toBeNull();
  });

  it("is null when the planId is missing or empty", () => {
    expect(parseStudyParams({ day: "2" })).toBeNull();
    expect(parseStudyParams({ planId: "", day: "2" })).toBeNull();
  });

  it("is null when params is not an object", () => {
    expect(parseStudyParams(null)).toBeNull();
  });
});

describe("a finished plan's pages, over Plan complete", () => {
  it("opens The Word, Your words and Quick Check for the plan, in its study", () => {
    expect(planPageHref("plan-1", "word")).toEqual({
      pathname: "/study/[planId]/word",
      params: { planId: "plan-1" },
    });
    expect(planPageHref("plan-1", "words").pathname).toBe("/study/[planId]/words");
    expect(planPageHref("plan-1", "recall").pathname).toBe("/study/[planId]/recall");
  });
});

describe("studyOpensAtItsFinish", () => {
  const PLAN_COMPLETE = "[planId]/plan-complete";

  it("finds the ask on the study's first page", () => {
    const study = {
      params: { planId: "plan-a" },
      state: { routes: [{ name: PLAN_COMPLETE, params: { planId: "plan-a", finish: "1" } }] },
    };
    expect(studyOpensAtItsFinish(study)).toBe(true);
  });

  it("finds the ask in the study's params, before its own stack is made", () => {
    const study = { params: { screen: PLAN_COMPLETE, params: { planId: "plan-a", finish: "1" } } };
    expect(studyOpensAtItsFinish(study)).toBe(true);
  });

  it("finds no ask in a study opened as usual", () => {
    const study = {
      params: { planId: "plan-a" },
      state: { routes: [{ name: "[planId]/index", params: { planId: "plan-a", day: "1" } }] },
    };
    expect(studyOpensAtItsFinish(study)).toBe(false);
  });

  it.each([null, undefined, "study", { state: { routes: [] } }])(
    "finds no ask in anything that isn't a study's route: %p",
    (route) => {
      expect(studyOpensAtItsFinish(route)).toBe(false);
    },
  );
});

describe("quickCheckReviewHref", () => {
  it("opens a day's review in Progress, from its list", () => {
    expect(quickCheckReviewHref("plan-a", 3, false)).toEqual({
      pathname: "/progress/quick-check-review",
      params: { planId: "plan-a", day: "3" },
    });
  });

  it("opens it over Plan complete, in the plan's study, when the list was opened there", () => {
    expect(quickCheckReviewHref("plan-a", 3, true)).toEqual({
      pathname: "/study/[planId]/quick-check-review",
      params: { planId: "plan-a", day: "3" },
    });
  });
});

describe("reflectionHref", () => {
  it("opens a reflection in Progress, from Your words", () => {
    expect(reflectionHref("r1", null)).toEqual({
      pathname: "/progress/reflection",
      params: { id: "r1" },
    });
  });

  it("opens it in the plan's study when Your words was opened over Plan complete", () => {
    expect(reflectionHref("r1", "plan-a")).toEqual({
      pathname: "/study/[planId]/reflection",
      params: { planId: "plan-a", id: "r1" },
    });
  });
});

describe("parseReflectionParams", () => {
  it("reads the reflection asked for", () => {
    expect(parseReflectionParams({ id: "r1" })).toEqual({ id: "r1" });
  });

  it("reads nothing from params without one", () => {
    expect(parseReflectionParams({})).toBeNull();
    expect(parseReflectionParams({ id: ["a", "b"] })).toBeNull();
  });
});

describe("wordBookHref", () => {
  it("opens a book's passages in Progress, from The Word", () => {
    expect(wordBookHref("Romans", null)).toEqual({
      pathname: "/progress/word-book",
      params: { book: "Romans" },
    });
  });

  it("opens them in the plan's study when The Word was opened over Plan complete", () => {
    expect(wordBookHref("Romans", "plan-a")).toEqual({
      pathname: "/study/[planId]/word-book",
      params: { planId: "plan-a", book: "Romans" },
    });
  });
});

describe("parseWordBookParams", () => {
  it("reads a book of the Bible", () => {
    expect(parseWordBookParams({ book: "1 Peter" })).toEqual({ book: "1 Peter" });
  });

  it("reads nothing that isn't one", () => {
    expect(parseWordBookParams({ book: "Hezekiah" })).toBeNull();
    expect(parseWordBookParams({})).toBeNull();
  });
});
