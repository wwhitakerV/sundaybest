import { bookOfReference } from "@/entities/scripture";

describe("bookOfReference", () => {
  it("finds the book a reference is in", () => {
    expect(bookOfReference("Romans 5:1-5")).toBe("Romans");
  });

  it("tells numbered books apart", () => {
    expect(bookOfReference("1 Peter 1:3–9")).toBe("1 Peter");
    expect(bookOfReference("2 Peter 1:3")).toBe("2 Peter");
  });

  it("reads a whole chapter, and a book named alone", () => {
    expect(bookOfReference("Genesis 16")).toBe("Genesis");
    expect(bookOfReference("Jude")).toBe("Jude");
  });

  it("knows a Psalm by its single name, and the Song by either", () => {
    expect(bookOfReference("Psalm 139:1-6")).toBe("Psalms");
    expect(bookOfReference("Song of Songs 2:4")).toBe("Song of Solomon");
  });

  it("ignores case", () => {
    expect(bookOfReference("romans 8:1")).toBe("Romans");
  });

  it("finds nothing in what isn't a book", () => {
    expect(bookOfReference("The sermon")).toBeNull();
    expect(bookOfReference("")).toBeNull();
  });
});
