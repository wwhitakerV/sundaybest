import { describeTotals } from "@/features/progress/logic/totals";

const SOME = { passages: 61, books: 23, reflections: 14, quickChecks: 4, right: 31, missed: 9 };
const NONE = { passages: 0, books: 0, reflections: 0, quickChecks: 0, right: 0, missed: 0 };

describe("describeTotals", () => {
  it("leads The Word's row with its passages, naming the page and its books under it", () => {
    expect(describeTotals(SOME).word).toEqual({
      title: "61 passages",
      line: "The Word · 23 books",
    });
  });

  it("leads Your words' row with its reflections, kept on this phone", () => {
    expect(describeTotals(SOME).words).toEqual({
      title: "14 reflections",
      line: "Your words · on this phone",
    });
  });

  it("leads Quick Check's row with how many were taken, and how much was remembered under it", () => {
    expect(describeTotals(SOME).quickCheck).toEqual({
      title: "4 Quick Checks",
      line: "31 of 40 remembered",
    });
  });

  it("counts one of each in the singular", () => {
    const one = describeTotals({
      passages: 1,
      books: 1,
      reflections: 1,
      quickChecks: 1,
      right: 1,
      missed: 0,
    });
    expect([one.word.title, one.word.line, one.words.title, one.quickCheck.title]).toEqual([
      "1 passage",
      "The Word · 1 book",
      "1 reflection",
      "1 Quick Check",
    ]);
  });

  it("still shows the numbers before anything's done, at zero", () => {
    const none = describeTotals(NONE);
    expect([none.word.title, none.words.title, none.quickCheck.title]).toEqual([
      "0 passages",
      "0 reflections",
      "0 Quick Checks",
    ]);
  });

  it("names only the page under a count of zero, and says no Quick Check's been taken", () => {
    const none = describeTotals(NONE);
    expect([none.word.line, none.words.line, none.quickCheck.line]).toEqual([
      "The Word",
      "Your words · on this phone",
      "None taken yet",
    ]);
  });
});
