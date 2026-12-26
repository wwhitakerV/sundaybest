import type { SermonPreview } from "@/features/plan-creation/data/search-sermons";
import {
  getNewPlanStepIndex,
  initialNewPlanState,
  newPlanReducer,
  type CheckedLink,
  type NewPlanState,
} from "@/features/plan-creation/logic/new-plan-flow";

const sermon: SermonPreview = {
  title: "Walking in the Light",
  church: "Cornerstone Church",
  thumbnailUrl: null,
  thumbnailColors: ["#111111", "#222222"],
  durationSeconds: 2_460,
  publishedOn: null,
  transcriptStatus: "available",
};
const checked: CheckedLink = {
  sermonId: "sermon-abc",
  sermon,
};
const LINK = "https://youtu.be/abc";
const IDLE = { status: "idle" };
const failed = { status: "failed", message: "No", canRetry: true } as const;

const find = (over: Partial<Extract<NewPlanState, { step: "find" }>> = {}): NewPlanState =>
  Object.freeze({ ...initialNewPlanState({ days: 5, quickCheck: true }), ...over }) as NewPlanState;

const preview = (over: Partial<Extract<NewPlanState, { step: "preview" }>> = {}): NewPlanState =>
  Object.freeze({
    step: "preview",
    query: "light",
    checked,
    days: 5,
    quickCheck: true,
    ...over,
  });

describe("initialNewPlanState", () => {
  it("starts finding a sermon, with an empty field and no link out", () => {
    expect(initialNewPlanState({ days: 3, quickCheck: false })).toEqual({
      step: "find",
      query: "",
      link: IDLE,
      days: 3,
      quickCheck: false,
    });
  });
});

describe("newPlanReducer", () => {
  describe("queryChanged", () => {
    it("holds what's typed, a search or a link alike", () => {
      expect(
        newPlanReducer(find(), { type: "queryChanged", query: "https://youtu.be/abc" }),
      ).toMatchObject({ step: "find", query: "https://youtu.be/abc" });
    });

    it("lets go of a link being checked, and of one that failed", () => {
      for (const link of [{ status: "checking", check: 1 } as const, failed]) {
        expect(
          newPlanReducer(find({ query: LINK, link }), { type: "queryChanged", query: "grace" }),
        ).toMatchObject({ query: "grace", link: IDLE });
      }
    });

    it("is ignored on preview", () => {
      const state = preview();
      expect(newPlanReducer(state, { type: "queryChanged", query: "x" })).toBe(state);
    });
  });

  describe("sermonOpened", () => {
    it("goes straight to the sermon's page, carrying the field, days and Quick Check", () => {
      const state = find({ query: "light", days: 4, quickCheck: false });
      expect(newPlanReducer(state, { type: "sermonOpened", checked })).toEqual({
        step: "preview",
        query: "light",
        checked,
        days: 4,
        quickCheck: false,
      });
    });

    it("is ignored on preview", () => {
      const state = preview();
      expect(newPlanReducer(state, { type: "sermonOpened", checked })).toBe(state);
    });
  });

  describe("linkChecking", () => {
    it("says the link's being checked, clearing an earlier failure", () => {
      expect(
        newPlanReducer(find({ query: LINK, link: failed }), { type: "linkChecking", check: 1 }),
      ).toMatchObject({ step: "find", query: LINK, link: { status: "checking", check: 1 } });
    });

    it("is ignored on preview", () => {
      const state = preview();
      expect(newPlanReducer(state, { type: "linkChecking", check: 1 })).toBe(state);
    });
  });

  describe("pasteFoundNoLink", () => {
    it("says there's no link to paste, the field left empty", () => {
      expect(newPlanReducer(find(), { type: "pasteFoundNoLink" })).toMatchObject({
        query: "",
        link: { status: "nothingToPaste" },
      });
    });

    it("lets go of it once the reader types, or goes back to the sermons", () => {
      const state = find({ link: { status: "nothingToPaste" } });
      expect(newPlanReducer(state, { type: "queryChanged", query: "g" })).toMatchObject({
        link: IDLE,
      });
      expect(newPlanReducer(state, { type: "browsed" })).toMatchObject({ link: IDLE });
    });

    it("is ignored on preview", () => {
      const state = preview();
      expect(newPlanReducer(state, { type: "pasteFoundNoLink" })).toBe(state);
    });
  });

  describe("browsed", () => {
    it("leaves a link that's failed, or still being checked, as it is", () => {
      for (const link of [failed, { status: "checking", check: 1 } as const]) {
        const state = find({ query: LINK, link });
        expect(newPlanReducer(state, { type: "browsed" })).toBe(state);
      }
    });
  });

  describe("linkRejected", () => {
    const rejected = { type: "linkRejected", check: 1, message: "No", canRetry: true } as const;

    it("says why the link won't work, and whether to try again", () => {
      const state = find({ query: LINK, link: { status: "checking", check: 1 } });
      expect(newPlanReducer(state, rejected)).toMatchObject({ query: LINK, link: failed });
    });

    it("is ignored once the same link's being checked again", () => {
      const state = find({ query: LINK, link: { status: "checking", check: 2 } });
      expect(newPlanReducer(state, rejected)).toBe(state);
    });

    it("is ignored on preview", () => {
      const state = preview();
      expect(newPlanReducer(state, rejected)).toBe(state);
    });
  });

  describe("linkAccepted", () => {
    const accepted = { type: "linkAccepted", check: 1, checked } as const;

    it("opens the sermon the link is for", () => {
      const state = find({ query: LINK, link: { status: "checking", check: 1 } });
      expect(newPlanReducer(state, accepted)).toMatchObject({ step: "preview", checked });
    });

    it("is ignored once the field's changed, or its link's being checked again", () => {
      for (const link of [{ status: "idle" } as const, { status: "checking", check: 2 } as const]) {
        const state = find({ query: LINK, link });
        expect(newPlanReducer(state, accepted)).toBe(state);
      }
    });

    it("is ignored after another sermon was opened and left", () => {
      const opened = newPlanReducer(find({ query: LINK, link: { status: "checking", check: 1 } }), {
        type: "sermonOpened",
        checked,
      });
      expect(newPlanReducer(opened, accepted)).toBe(opened);
      const back = newPlanReducer(opened, { type: "back" });
      expect(newPlanReducer(back, accepted)).toBe(back);
    });
  });

  describe("back", () => {
    it("returns to finding, keeping what was typed", () => {
      const next = newPlanReducer(preview({ query: "light" }), { type: "back" });
      expect(next).toMatchObject({ step: "find", query: "light", link: IDLE });
      expect(next).not.toHaveProperty("checked");
    });

    it("is ignored while finding", () => {
      const state = find();
      expect(newPlanReducer(state, { type: "back" })).toBe(state);
    });
  });

  describe("daysPicked", () => {
    it("sets days on preview", () => {
      expect(newPlanReducer(preview(), { type: "daysPicked", days: 7 })).toMatchObject({ days: 7 });
    });

    it("is ignored while finding", () => {
      const state = find();
      expect(newPlanReducer(state, { type: "daysPicked", days: 7 })).toBe(state);
    });
  });

  describe("quickCheckSet", () => {
    it("sets Quick Check on preview", () => {
      expect(newPlanReducer(preview(), { type: "quickCheckSet", quickCheck: false })).toMatchObject(
        { quickCheck: false },
      );
    });

    it("is ignored while finding", () => {
      const state = find();
      expect(newPlanReducer(state, { type: "quickCheckSet", quickCheck: false })).toBe(state);
    });
  });
});

describe("getNewPlanStepIndex", () => {
  it("is 0 while finding and 1 on preview", () => {
    expect(getNewPlanStepIndex(find())).toBe(0);
    expect(getNewPlanStepIndex(preview())).toBe(1);
  });
});
