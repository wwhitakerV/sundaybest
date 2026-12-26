/**
 * A passage's words without the double quote marks it can't pair: a verse cut
 * from the end of a speech keeps its closing ” but not the “ that opened it.
 * Marks that open and close are kept; single marks are left alone, since ’ is
 * also an apostrophe.
 */
export function withoutStrayQuotes(text: string): string {
  const drop = new Set<number>();
  const open: number[] = [];
  [...text].forEach((sign, at) => {
    if (sign === "“") open.push(at);
    else if (sign === "”" && open.pop() === undefined) drop.add(at);
  });
  for (const at of open) drop.add(at);
  return [...text]
    .filter((_, at) => !drop.has(at))
    .join("")
    .trim();
}
