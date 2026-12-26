import { splitMatches } from "@/utils/search/splitMatches";

describe("splitMatches", () => {
  it("marks every place the words appear, in any case", () => {
    expect(splitMatches("Grace upon grace", "GRACE")).toEqual([
      { text: "Grace", match: true },
      { text: " upon ", match: false },
      { text: "grace", match: true },
    ]);
  });

  it("leaves a line whole when the words aren't in it, or there are none", () => {
    for (const words of ["mercy", "  "]) {
      expect(splitMatches("Grace", words)).toEqual([{ text: "Grace", match: false }]);
    }
  });
});
