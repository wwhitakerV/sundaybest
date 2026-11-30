import { quoteVerses } from "@/entities/scripture";

const MATTHEW = {
  book: "Matthew",
  chapter: 28,
  verses: [
    { number: 16, text: "Then the eleven disciples went to Galilee." },
    { number: 17, text: "When they saw him, they worshiped him; but some doubted." },
    { number: 18, text: "Then Jesus came to them." },
  ],
};
const FIRST_JOHN = { book: "1 John", chapter: 4, verses: [{ number: 8, text: "God is love." }] };

describe("quoteVerses", () => {
  it("quotes a verse the day's Scripture holds", () => {
    expect(quoteVerses("Matthew 28:17", [MATTHEW])).toBe(
      "When they saw him, they worshiped him; but some doubted.",
    );
  });

  it("quotes a run of verses, in order", () => {
    expect(quoteVerses("Matthew 28:16-17", [MATTHEW])).toBe(
      "Then the eleven disciples went to Galilee. When they saw him, they worshiped him; but some doubted.",
    );
  });

  it("reads a run written with a dash", () => {
    expect(quoteVerses("Matthew 28:16–17", [MATTHEW])).not.toBeNull();
  });

  it("finds a numbered book", () => {
    expect(quoteVerses("1 John 4:8", [MATTHEW, FIRST_JOHN])).toBe("God is love.");
  });

  it("quotes nothing it doesn't hold every verse of", () => {
    expect(quoteVerses("Matthew 28:18-19", [MATTHEW])).toBeNull();
  });

  it("quotes nothing from another chapter", () => {
    expect(quoteVerses("Matthew 27:17", [MATTHEW])).toBeNull();
  });

  it.each(["Matthew", "Matthew 28", "28:17", "Matthew 28:20-29:1", ""])(
    "quotes nothing for a reference it can't read: %p",
    (reference) => {
      expect(quoteVerses(reference, [MATTHEW])).toBeNull();
    },
  );
});
