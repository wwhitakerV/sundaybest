import { splitVersePrompt } from "@/entities/study";

describe("splitVersePrompt", () => {
  it("finds a blank of any length", () => {
    expect(splitVersePrompt("For God so loved the _____.")).toEqual({
      before: "For God so loved the ",
      after: ".",
    });
  });

  it("splits a verse around its blank, without the instruction or quote marks", () => {
    expect(
      splitVersePrompt("Finish the verse: “…and this is not from yourselves, it is the ___.”"),
    ).toEqual({ before: "…and this is not from yourselves, it is the ", after: "." });
  });

  it("keeps a verse with no instruction as it is", () => {
    expect(splitVersePrompt("For it is by ___ you have been saved")).toEqual({
      before: "For it is by ",
      after: " you have been saved",
    });
  });

  it("finds nothing to split in a prompt with no blank", () => {
    expect(splitVersePrompt("Who does Jesus invite?")).toBeNull();
  });
});
