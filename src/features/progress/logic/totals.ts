/** What's counted for Progress's rows: across every plan on Progress, one plan's on Plan complete. */
export type Totals = {
  passages: number;
  books: number;
  reflections: number;
  quickChecks: number;
  /** Quick Check answers remembered, and missed. */
  right: number;
  missed: number;
};

/** A row's words: its count as its title, and the page it opens with a fact under it. */
export type TotalRow = { title: string; line: string };

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * Progress's three rows, each led by its number, even at zero: "61 passages"
 * over "The Word · 23 books"; "14 reflections" over "Your words · on this
 * phone"; "4 Quick Checks" over "31 of 40 remembered".
 */
export function describeTotals(totals: Totals): {
  word: TotalRow;
  words: TotalRow;
  quickCheck: TotalRow;
} {
  const { passages, books, reflections, quickChecks, right, missed } = totals;
  const asked = right + missed;
  return {
    word: {
      title: plural(passages, "passage", "passages"),
      line: passages > 0 ? `The Word · ${plural(books, "book", "books")}` : "The Word",
    },
    words: {
      title: plural(reflections, "reflection", "reflections"),
      line: "Your words · on this phone",
    },
    quickCheck: {
      title: plural(quickChecks, "Quick Check", "Quick Checks"),
      line: asked > 0 ? `${right} of ${asked} remembered` : "None taken yet",
    },
  };
}
