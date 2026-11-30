import { hashString } from "@/utils/random/hashString";

describe("hashString", () => {
  it("gives the same number for the same text, every time", () => {
    expect(hashString("plan-1")).toBe(hashString("plan-1"));
  });

  it("gives different numbers for texts that differ by one character", () => {
    expect(hashString("plan-1")).not.toBe(hashString("plan-2"));
  });

  it("is an unsigned 32-bit integer, ready to seed mulberry32", () => {
    for (const text of ["", "a", "00000000-0000-4000-8000-0000000003e8"]) {
      const hash = hashString(text);
      expect(Number.isInteger(hash)).toBe(true);
      expect(hash).toBeGreaterThanOrEqual(0);
      expect(hash).toBeLessThan(2 ** 32);
    }
  });

  it("matches FNV-1a's published value, so it never drifts", () => {
    // FNV-1a 32-bit of "a" is 0xe40c292c.
    expect(hashString("a")).toBe(0xe40c292c);
  });
});
