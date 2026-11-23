/**
 * Words as a list in a sentence: "Pray", "Devotion and Scripture",
 * "Devotion, Scripture and Pray" — commas between, "and" before the last.
 * Nothing for no words.
 */
export function joinWithAnd(words: readonly string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}
