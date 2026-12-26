const WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
] as const;

/** A count as it's said: a word up to twelve, a number past it. */
export function countWord(count: number): string {
  return (count >= 0 ? WORDS.at(count) : undefined) ?? String(count);
}

function capitalised(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** "You showed up six times." — "once" and "twice" as they're said. */
export function showedUpLine(days: number): string {
  const times = days === 1 ? "once" : days === 2 ? "twice" : `${countWord(days)} times`;
  return `You showed up ${times}.`;
}

/** "Nine books." */
export function booksLine(books: number): string {
  return `${capitalised(countWord(books))} ${books === 1 ? "book" : "books"}.`;
}

/** "Four days in." — where a plan part-way through is, with no push to go on. */
export function daysInLine(days: number): string {
  return `${capitalised(countWord(days))} ${days === 1 ? "day" : "days"} in.`;
}

/** "You finished Break the Cycle." */
export function finishedLine(title: string): string {
  return `You finished ${title}.`;
}

/** The end card's one small line of numbers: "6 DAYS · 9 BOOKS · 14/18". */
export function endFacts(facts: {
  days: number;
  books: number;
  quickCheck: { right: number; missed: number } | null;
}): string {
  const parts = [
    `${String(facts.days)} ${facts.days === 1 ? "DAY" : "DAYS"}`,
    `${String(facts.books)} ${facts.books === 1 ? "BOOK" : "BOOKS"}`,
  ];
  if (facts.quickCheck) {
    const { right, missed } = facts.quickCheck;
    parts.push(`${String(right)}/${String(right + missed)}`);
  }
  return parts.join(" · ");
}
