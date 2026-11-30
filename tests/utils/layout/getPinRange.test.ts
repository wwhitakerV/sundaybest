import { getPinRange } from "@/utils/layout/getPinRange";

/** A section's heading 1000pt down the page, two lines below it to join, ending at 2000. */
const SECTION = {
  headY: 1000,
  headHeight: 16,
  joins: [
    { y: 1100, height: 22 },
    { y: 1150, height: 16 },
  ],
  endY: 2000,
};
/** A bar whose first line sits 60pt down the screen, 8pt between its lines and at its foot. */
const BAR = { clearTop: 60, gap: 8, pad: 8 };

describe("getPinRange", () => {
  it("pins the heading when it reaches the bar's first line", () => {
    expect(getPinRange({ ...SECTION, ...BAR }).pinAt).toBe(940);
  });

  it("joins each line when it reaches its own slot in the bar, in turn", () => {
    // The first under the heading (60 + 16 + 8); the second under that (+ 22 + 8).
    expect(getPinRange({ ...SECTION, ...BAR }).joinAts).toEqual([1016, 1036]);
  });

  it("lets the section's end push the bar off once it reaches the bar's foot", () => {
    // The bar: 60 + 16 + (8 + 22) + (8 + 16) + 8 = 138.
    expect(getPinRange({ ...SECTION, ...BAR }).releaseAt).toBe(1862);
  });

  it("never joins a line before the heading's pinned", () => {
    const range = getPinRange({ ...SECTION, joins: [{ y: 1010, height: 16 }], ...BAR });
    expect(range.joinAts).toEqual([range.pinAt]);
  });

  it("never joins a line before the one above it", () => {
    const range = getPinRange({
      ...SECTION,
      joins: [
        { y: 1100, height: 22 },
        { y: 1101, height: 16 },
      ],
      ...BAR,
    });
    expect(range.joinAts).toEqual([1016, 1016]);
  });

  it("never pushes off before the last line's joined", () => {
    const range = getPinRange({ ...SECTION, endY: 1100, ...BAR });
    expect(range.releaseAt).toBe(1036);
  });

  it("holds the heading alone when there's nothing to join", () => {
    const range = getPinRange({ ...SECTION, joins: [], ...BAR });
    expect(range).toEqual({ pinAt: 940, joinAts: [], releaseAt: 1916 });
  });
});
