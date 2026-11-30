import {
  GALLERY_PLANS,
  galleryTexts,
  galleryProgress,
  galleryStages,
  stageLabel,
} from "@/features/progress/logic/sculpture-gallery";

const BOTH = { reflect: true, quickCheck: true };
const NEITHER = { reflect: false, quickCheck: false };

describe("galleryStages", () => {
  it("walks each day's required steps in order: Devotion, Scripture, Pray", () => {
    expect(galleryStages(2, NEITHER)).toEqual([
      { day: 1, step: "read" },
      { day: 1, step: "scripture" },
      { day: 1, step: "pray" },
      { day: 2, step: "read" },
      { day: 2, step: "scripture" },
      { day: 2, step: "pray" },
    ]);
  });

  it("adds Reflect and Quick Check to each day once they're switched on", () => {
    expect(galleryStages(1, BOTH).map((stage) => stage.step)).toEqual([
      "read",
      "scripture",
      "pray",
      "reflect",
      "quickCheck",
    ]);
  });
});

describe("galleryProgress", () => {
  const stages = galleryStages(2, NEITHER);

  it("is the bare plaster at stage 0", () => {
    expect(galleryProgress(stages, 0)).toEqual({});
  });

  it("is every step up to the stage picked, by day", () => {
    expect(galleryProgress(stages, 4)).toEqual({ 1: ["read", "scripture", "pray"], 2: ["read"] });
  });

  it("holds at the finished sculpture past the last stage", () => {
    expect(galleryProgress(stages, 99)).toEqual(galleryProgress(stages, stages.length));
  });
});

describe("stageLabel", () => {
  const stages = galleryStages(2, BOTH);

  it("names the bare plaster", () => {
    expect(stageLabel(stages, 0)).toBe("Bare plaster");
  });

  it("names the day and the step just grown", () => {
    expect(stageLabel(stages, 2)).toBe("Day 1 · Scripture");
    expect(stageLabel(stages, 5)).toBe("Day 1 · Quick Check");
  });
});

describe("GALLERY_PLANS", () => {
  it("is a dozen different plans", () => {
    expect(new Set(GALLERY_PLANS).size).toBe(12);
  });
});

describe("galleryTexts", () => {
  it("gives every day of a plan its references, its prayer and a reflection", () => {
    const texts = galleryTexts(7);
    for (let day = 1; day <= 7; day += 1) {
      expect(texts[day]?.scripture?.length).toBeGreaterThan(0);
      expect(texts[day]?.pray?.length).toBeGreaterThan(40);
      expect(texts[day]?.reflect?.length).toBeGreaterThan(0);
    }
  });

  it("gives each day different words", () => {
    const texts = galleryTexts(3);
    expect(texts[2]?.pray).not.toBe(texts[1]?.pray);
  });
});
