import {
  booksLine,
  countWord,
  daysInLine,
  endFacts,
  finishedLine,
  showedUpLine,
} from "@/features/progress/logic/film-copy";

describe("film copy", () => {
  it("says small numbers as words, and larger ones as numbers", () => {
    expect(countWord(1)).toBe("one");
    expect(countWord(12)).toBe("twelve");
    expect(countWord(13)).toBe("13");
  });

  it("says how many times they showed up", () => {
    expect(showedUpLine(6)).toBe("You showed up six times.");
    expect(showedUpLine(1)).toBe("You showed up once.");
  });

  it("counts the books they read", () => {
    expect(booksLine(9)).toBe("Nine books.");
    expect(booksLine(1)).toBe("One book.");
  });

  it("says how far into the plan they are, with no push to go on", () => {
    expect(daysInLine(4)).toBe("Four days in.");
    expect(daysInLine(1)).toBe("One day in.");
  });

  it("names the plan they finished", () => {
    expect(finishedLine("Break the Cycle")).toBe("You finished Break the Cycle.");
  });

  it("sets the end card's numbers as one small line", () => {
    expect(endFacts({ days: 6, books: 9, quickCheck: { right: 14, missed: 4 } })).toBe(
      "6 DAYS · 9 BOOKS · 14/18",
    );
    expect(endFacts({ days: 1, books: 1, quickCheck: null })).toBe("1 DAY · 1 BOOK");
  });
});
