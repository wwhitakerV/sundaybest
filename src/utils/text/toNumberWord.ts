const WORDS = [
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
  "Twenty",
] as const;

/**
 * A count as a capitalised word, as it opens a sentence — "Ten" — from one
 * to twenty; any other number (past twenty, zero, a fraction, a negative) as
 * its digits.
 */
export function toNumberWord(count: number): string {
  if (!Number.isInteger(count) || count < 1) return String(count);
  return WORDS.at(count - 1) ?? String(count);
}
