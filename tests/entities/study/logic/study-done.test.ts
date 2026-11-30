import { isStudyDone } from "@/entities/study";

describe("isStudyDone", () => {
  it("is done with Devotion, Scripture and Pray — Reflect is optional", () => {
    expect(isStudyDone(["read", "scripture", "pray"])).toBe(true);
  });

  it("is not done while Scripture isn't", () => {
    expect(isStudyDone(["read", "reflect", "pray"])).toBe(false);
  });
});
