import { storyLines } from "@/features/progress/logic/story-lines";

describe("storyLines", () => {
  it("takes a line at a time, as the story's written", () => {
    expect(storyLines("This day was about rest.\nIt was never yours alone.")).toEqual([
      "This day was about rest.",
      "It was never yours alone.",
    ]);
  });

  it("parts a story written before lines at its sentences' ends", () => {
    expect(storyLines("You started here. Then you named it! Why? Because it matters.")).toEqual([
      "You started here.",
      "Then you named it!",
      "Why?",
      "Because it matters.",
    ]);
  });

  it("keeps a passage's reference whole", () => {
    expect(storyLines("That's the point of Matthew 18:21. It still is.")).toEqual([
      "That's the point of Matthew 18:21.",
      "It still is.",
    ]);
  });

  it("drops empty lines and stray space", () => {
    expect(storyLines("  One line.\n\n  Another line.  ")).toEqual(["One line.", "Another line."]);
  });
});

describe("storyLines, abbreviations", () => {
  it("never parts a line at a saint's or a title's full stop", () => {
    expect(storyLines("St. Paul wrote it. Dr. Luke kept the record.")).toEqual([
      "St. Paul wrote it.",
      "Dr. Luke kept the record.",
    ]);
  });

  it("parts a single statement written without a break as just itself", () => {
    expect(storyLines("God's love comes first.")).toEqual(["God's love comes first."]);
  });
});
