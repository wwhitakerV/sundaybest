import type { ApiPlanDetail } from "@/core/api/contracts";
import {
  buildQuickCheckList,
  describeColophon,
  describeDayRow,
  quickCheckMarks,
  searchQuickCheckList,
} from "@/features/progress/logic/quick-check-list";
import { aRecalledQuickCheck } from "@tests/factories/api-lists";
import { aPlan } from "@tests/factories/api-plans";

const TODAY = "2026-09-23";

type Day = ApiPlanDetail["days"][number];

const PLAN = aPlan({ seed: 31, lengthDays: 3, status: "active", completedDays: 1 });

/** Day `n` of the plan, its standing as given. */
function day(n: number, changes: Partial<Day> = {}, progress: Partial<Day["progress"]> = {}): Day {
  const base = PLAN.days.find((candidate) => candidate.dayNumber === n);
  if (!base) throw new Error(`no day ${n}`);
  return { ...base, ...changes, progress: { ...base.progress, ...progress } };
}

const STANDING = { id: "qc", questionCount: 3, answeredCount: 0, correctCount: 0 };

/** Day `n`'s Quick Check, finished: `missed` of its three wrong. */
function recalled(planId: string, n: number, missed: number, completedAt = "2026-09-20T12:00:00Z") {
  return aRecalledQuickCheck({
    planId,
    dayNumber: n,
    completedAt,
    questions: [0, 1, 2].map((index) => ({
      id: `q-${planId}-${n}-${index}`,
      prompt: "Asked?",
      answer: "Answer",
      chosen: "Chosen",
      correct: index >= missed,
      scripture: false,
      reference: null,
      explanation: null,
    })),
  });
}

describe("describeDayRow", () => {
  it("names a day taken by its passage and what it missed, with its capsule", () => {
    const row = describeDayRow(day(1), recalled(PLAN.id, 1, 2), TODAY);
    expect(row).toMatchObject({
      state: "taken",
      title: day(1).reading.title,
      detail: `Day 1 · ${day(1).scriptureReference.reference} · 2 missed`,
    });
    expect(row?.state === "taken" && row.dots.map((dot) => dot.correct)).toEqual([
      false,
      false,
      true,
    ]);
  });

  it("says a day taken with nothing missed is all correct", () => {
    expect(describeDayRow(day(1), recalled(PLAN.id, 1, 0), TODAY)).toMatchObject({
      detail: `Day 1 · ${day(1).scriptureReference.reference} · All correct`,
    });
  });

  it("calls a day ready to take once its study's done", () => {
    const ready = day(
      2,
      { quickCheck: { ...STANDING, status: "notStarted" } },
      { status: "completed", completedSteps: ["read", "scripture", "pray"] },
    );
    expect(describeDayRow(ready, undefined, TODAY)).toMatchObject({
      state: "ready",
      label: "DAY 2 · READY TO TAKE",
      action: "Start",
    });
  });

  it("calls a day under way in progress, to continue", () => {
    const partway = day(
      2,
      { quickCheck: { ...STANDING, status: "inProgress" } },
      { status: "completed", completedSteps: ["read", "scripture", "pray"] },
    );
    expect(describeDayRow(partway, undefined, TODAY)).toMatchObject({
      state: "partway",
      label: "DAY 2 · IN PROGRESS",
      action: "Continue",
    });
  });

  it("waits on the day's study while it isn't done", () => {
    const open = day(2, {}, { status: "available", completedSteps: ["read"] });
    expect(describeDayRow(open, undefined, TODAY)).toMatchObject({
      state: "studyLeft",
      detail: "Day 2 · After the day's study",
    });
  });

  it("says when a day not open yet opens", () => {
    const at = (scheduledOn: string | null) =>
      describeDayRow(day(3, {}, { status: "locked", scheduledOn }), undefined, TODAY);
    expect(at("2026-09-24")).toMatchObject({ state: "notOpen", detail: "Day 3 · Opens tomorrow" });
    expect(at("2026-09-25")).toMatchObject({ detail: "Day 3 · Opens Friday" });
    expect(at("2026-10-09")).toMatchObject({ detail: "Day 3 · Opens Oct 9" });
    expect(at(null)).toMatchObject({ detail: "Day 3 · Not open yet" });
  });

  it("leaves out a day with no Quick Check", () => {
    expect(describeDayRow(day(1, { quickCheckId: null }), undefined, TODAY)).toBeNull();
  });
});

describe("buildQuickCheckList", () => {
  const OTHER = aPlan({ seed: 32, lengthDays: 2, status: "active", completedDays: 1 });

  it("lists each started plan's days in order, 1, 2, 3", () => {
    const [section] = buildQuickCheckList([PLAN], [recalled(PLAN.id, 1, 0)], null, TODAY);
    expect(section?.rows.map((row) => row.dayNumber)).toEqual([1, 2, 3]);
  });

  it("puts the plan taken most lately first", () => {
    const sections = buildQuickCheckList(
      [PLAN, OTHER],
      [recalled(PLAN.id, 1, 0, "2026-09-10T12:00:00Z"), recalled(OTHER.id, 1, 0)],
      null,
      TODAY,
    );
    expect(sections.map((section) => section.planId)).toEqual([OTHER.id, PLAN.id]);
  });

  it("puts a plan with one ready to take at the very top", () => {
    const waiting: ApiPlanDetail = {
      ...PLAN,
      days: PLAN.days.map((candidate) =>
        candidate.dayNumber === 2
          ? {
              ...candidate,
              quickCheck: { ...STANDING, status: "notStarted" },
              progress: { ...candidate.progress, completedSteps: ["read", "scripture", "pray"] },
            }
          : candidate,
      ),
    };
    const sections = buildQuickCheckList(
      [waiting, OTHER],
      [recalled(PLAN.id, 1, 0, "2026-09-10T12:00:00Z"), recalled(OTHER.id, 1, 0)],
      null,
      TODAY,
    );
    expect(sections[0]?.planId).toBe(PLAN.id);
  });

  it("leaves out plans never started, samples, and those without Quick Checks", () => {
    const sections = buildQuickCheckList(
      [
        { ...PLAN, startedAt: null },
        { ...OTHER, isSample: true },
        { ...PLAN, id: "no-checks", quickCheckEnabled: false },
      ],
      [],
      null,
      TODAY,
    );
    expect(sections).toEqual([]);
  });

  it("leaves out an archived plan", () => {
    expect(buildQuickCheckList([{ ...PLAN, status: "archived" }], [], null, TODAY)).toEqual([]);
  });

  it("holds only the plan it was opened for", () => {
    const sections = buildQuickCheckList([PLAN, OTHER], [], OTHER.id, TODAY);
    expect(sections.map((section) => section.planId)).toEqual([OTHER.id]);
  });
});

describe("searchQuickCheckList", () => {
  const sections = buildQuickCheckList([PLAN], [recalled(PLAN.id, 1, 0)], null, TODAY);

  it("keeps a whole plan whose name matches", () => {
    const found = searchQuickCheckList(sections, PLAN.title.slice(0, 5).toLowerCase());
    expect(found[0]?.rows).toHaveLength(3);
  });

  it("keeps only the days whose title or passage matches", () => {
    const found = searchQuickCheckList(sections, day(2).reading.title);
    expect(found[0]?.rows.map((row) => row.dayNumber)).toEqual([2]);
  });

  it("keeps nothing when nothing matches", () => {
    expect(searchQuickCheckList(sections, "zzzz")).toEqual([]);
  });

  it("keeps everything with nothing typed", () => {
    expect(searchQuickCheckList(sections, "  ")).toEqual(sections);
  });
});

describe("describeColophon", () => {
  it("counts what was correct across every Quick Check, in capitals", () => {
    expect(describeColophon([recalled("a", 1, 1), recalled("b", 1, 0)])).toBe(
      "5 OF 6 CORRECT · 2 QUICK CHECKS",
    );
  });

  it("says nothing before any are taken", () => {
    expect(describeColophon([])).toBeNull();
  });

  it("says one Quick Check, not one Quick Checks", () => {
    expect(describeColophon([recalled("a", 1, 0)])).toBe("3 OF 3 CORRECT · 1 QUICK CHECK");
  });
});

describe("quickCheckMarks", () => {
  it("marks each book with what was correct, then what was missed, there", () => {
    const quickCheck = { ...recalled("a", 1, 1), reference: "Romans 5:1-5" };
    expect(quickCheckMarks([quickCheck]).get("Romans")).toEqual([
      { tone: "correct", weight: 2 },
      { tone: "incorrect", weight: 1 },
    ]);
  });

  it("counts a question by its own verse when it has one", () => {
    const base = recalled("a", 1, 0);
    const [first, ...rest] = base.questions;
    if (!first) throw new Error("the Quick Check should have a question");
    const quickCheck = {
      ...base,
      reference: "Romans 5:1-5",
      questions: [{ ...first, reference: "Psalm 23:1" }, ...rest],
    };
    const marks = quickCheckMarks([quickCheck]);
    expect(marks.get("Psalms")).toEqual([{ tone: "correct", weight: 1 }]);
    expect(marks.get("Romans")).toEqual([{ tone: "correct", weight: 2 }]);
  });

  it("marks nothing for a passage it can't place", () => {
    expect(quickCheckMarks([{ ...recalled("a", 1, 0), reference: "The sermon" }]).size).toBe(0);
  });
});
