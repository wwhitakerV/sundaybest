import { readingPaperSchema, updateSettingsRequestSchema } from "@/core/api/contracts";

describe("readingPaperSchema", () => {
  it.each(["cloud", "cream", "strato", "night"])("takes %s as it is", (paper) => {
    expect(readingPaperSchema.parse(paper)).toBe(paper);
  });

  it.each([
    ["white", "cloud"],
    ["ivory", "cream"],
    ["sepia", "cream"],
    ["dusk", "night"],
  ])("reads a paper saved before the four, %s, as %s", (saved, paper) => {
    expect(readingPaperSchema.parse(saved)).toBe(paper);
  });

  it("rejects a paper it doesn't know", () => {
    expect(readingPaperSchema.safeParse("parchment").success).toBe(false);
  });

  it("maps an old paper in a queued settings change", () => {
    expect(updateSettingsRequestSchema.parse({ readingPaper: "dusk" })).toEqual({
      readingPaper: "night",
    });
  });
});
