const NUMERALS: readonly (readonly [number, string])[] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** A small count as a Roman numeral, as a printed order of service numbers its parts: 3 → "III". */
export function toRoman(value: number): string {
  let rest = Math.max(0, Math.floor(value));
  let numeral = "";
  for (const [amount, letters] of NUMERALS) {
    while (rest >= amount) {
      numeral += letters;
      rest -= amount;
    }
  }
  return numeral;
}
