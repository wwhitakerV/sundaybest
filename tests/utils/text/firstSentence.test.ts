import { firstSentence } from "@/utils/text/firstSentence";

describe("firstSentence", () => {
  it("is the text up to its first full stop", () => {
    expect(firstSentence("Grace comes first. Then obedience.")).toBe("Grace comes first.");
  });

  it("ends at a question or an exclamation too", () => {
    expect(firstSentence("Who is it? Him.")).toBe("Who is it?");
  });

  it("is the whole text when nothing ends it", () => {
    expect(firstSentence("  Grace comes first ")).toBe("Grace comes first");
  });
});
