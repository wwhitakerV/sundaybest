import {
  buildBookPassages,
  buildTestamentSections,
  describeWordCaption,
} from "@/features/progress/logic/word-book";

/** A passage finished in a plan, on a day. */
function passage(book: string, chapter: number, planId = "peace", dayNumber = 1) {
  return {
    reference: `${book} ${chapter}:1–5`,
    book,
    chapter,
    verseStart: 1,
    text: "In the beginning.",
    planId,
    dayNumber,
    completedAt: "2026-10-01T12:00:00.000Z",
  };
}

describe("describeWordCaption", () => {
  it("counts the books and passages studied", () => {
    expect(
      describeWordCaption([passage("Romans", 5), passage("Romans", 8), passage("Psalms", 23)]),
    ).toBe("2 BOOKS · 3 PASSAGES");
    expect(describeWordCaption([passage("Romans", 5)])).toBe("1 BOOK · 1 PASSAGE");
  });

  it("says nothing before the first passage", () => {
    expect(describeWordCaption([])).toBeNull();
  });
});

describe("buildTestamentSections", () => {
  it("parts the studied books by Testament, in Bible order, each with its count", () => {
    expect(
      buildTestamentSections([
        { book: "Genesis", count: 1 },
        { book: "Psalms", count: 3 },
        { book: "Romans", count: 4 },
      ]),
    ).toEqual([
      {
        testament: "OLD TESTAMENT",
        rows: [
          { book: "Genesis", detail: "1 passage" },
          { book: "Psalms", detail: "3 passages" },
        ],
      },
      { testament: "NEW TESTAMENT", rows: [{ book: "Romans", detail: "4 passages" }] },
    ]);
  });

  it("leaves out a Testament with nothing studied", () => {
    expect(buildTestamentSections([{ book: "Romans", count: 1 }]).map((s) => s.testament)).toEqual([
      "NEW TESTAMENT",
    ]);
  });
});

describe("buildBookPassages", () => {
  const PLANS = [{ id: "peace", title: "Peace with God", thumbnailUrl: null }];

  it("gives a book's passages in chapter order, each named in capitals", () => {
    const shown = buildBookPassages(
      [passage("Romans", 8), passage("Romans", 5), passage("Psalms", 23)],
      "Romans",
      PLANS,
    );
    expect(shown.map((item) => item.label)).toEqual(["ROMANS 5:1–5", "ROMANS 8:1–5"]);
  });

  it("says which plan and day each came from", () => {
    const [first] = buildBookPassages([passage("Romans", 5, "peace", 3)], "Romans", PLANS);
    expect(first?.source).toEqual({
      planId: "peace",
      dayNumber: 3,
      title: "Peace with God",
      thumbnailUrl: null,
    });
  });

  it("keeps the day of a plan no longer listed, without its name", () => {
    const [first] = buildBookPassages([passage("Romans", 5, "gone", 2)], "Romans", PLANS);
    expect(first?.source).toEqual({
      planId: "gone",
      dayNumber: 2,
      title: null,
      thumbnailUrl: null,
    });
  });
});
