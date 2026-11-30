import { BIBLE_BOOKS, bookLineShare } from "@/entities/scripture";

describe("bookLineShare", () => {
  it("draws the longest book, Psalms, at full height", () => {
    expect(bookLineShare(150)).toBeCloseTo(1);
  });

  it("keeps a one-chapter book visible beside it", () => {
    expect(bookLineShare(1)).toBeGreaterThan(0.14);
  });

  it("grows with a book's length", () => {
    expect(bookLineShare(16)).toBeGreaterThan(bookLineShare(4));
  });
});

describe("BIBLE_BOOKS", () => {
  it("holds all 66 books, Genesis to Revelation", () => {
    expect(BIBLE_BOOKS).toHaveLength(66);
    expect(BIBLE_BOOKS[0]?.name).toBe("Genesis");
    expect(BIBLE_BOOKS.at(-1)?.name).toBe("Revelation");
  });
});
