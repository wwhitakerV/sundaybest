import {
  buildBookGroups,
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
    ).toBe("2 books · 3 passages");
    expect(describeWordCaption([passage("Romans", 5)])).toBe("1 book · 1 passage");
  });

  it("says nothing before the first passage", () => {
    expect(describeWordCaption([])).toBeNull();
  });
});

describe("buildTestamentSections", () => {
  const PASSAGES = [
    { ...passage("Genesis", 1), completedAt: "2026-09-01T12:00:00.000Z" },
    { ...passage("Romans", 5), completedAt: "2026-09-02T12:00:00.000Z" },
    {
      ...passage("Romans", 8),
      text: "Nothing can separate us.",
      completedAt: "2026-09-09T12:00:00.000Z",
    },
  ];

  it("parts the books read by Testament, in Bible order", () => {
    expect(
      buildTestamentSections(PASSAGES).map((section) => ({
        testament: section.testament,
        books: section.rows.map((row) => row.book),
      })),
    ).toEqual([
      { testament: "OLD TESTAMENT", books: ["Genesis"] },
      { testament: "NEW TESTAMENT", books: ["Romans"] },
    ]);
  });

  it("gives each book its count beside its name, its latest passage's words, and their reference under them", () => {
    const romans = buildTestamentSections(PASSAGES)[1]?.rows[0];
    expect(romans).toEqual({
      book: "Romans",
      count: "2 passages",
      body: "Nothing can separate us.",
      meta: "Romans 8:1–5",
    });
  });

  it("leaves out a Testament with nothing read", () => {
    expect(buildTestamentSections([passage("Romans", 1)]).map((s) => s.testament)).toEqual([
      "NEW TESTAMENT",
    ]);
  });
});

describe("buildBookGroups", () => {
  const PLANS = [
    { id: "peace", title: "Peace with God", thumbnailUrl: null },
    { id: "hope", title: "Living Hope", thumbnailUrl: null },
  ];

  it("groups a book's passages under the plan they were read in, the latest first", () => {
    const groups = buildBookGroups(
      [
        { ...passage("Romans", 5, "peace", 3), completedAt: "2026-09-01T12:00:00.000Z" },
        { ...passage("Romans", 12, "hope", 1), completedAt: "2026-09-10T12:00:00.000Z" },
        passage("Psalms", 23, "hope", 2),
      ],
      "Romans",
      PLANS,
    );
    expect(groups.map((group) => group.title)).toEqual(["Living Hope", "Peace with God"]);
  });

  it("gives each passage in a plan its day and reference as its label, by day", () => {
    const [group] = buildBookGroups(
      [passage("Romans", 8, "peace", 5), passage("Romans", 5, "peace", 3)],
      "Romans",
      PLANS,
    );
    expect(group?.passages.map((item) => item.label)).toEqual([
      "DAY 3 · ROMANS 5:1–5",
      "DAY 5 · ROMANS 8:1–5",
    ]);
  });

  it("gathers a plan no longer listed as an earlier plan", () => {
    const [group] = buildBookGroups([passage("Romans", 5, "gone", 2)], "Romans", PLANS);
    expect(group).toMatchObject({ title: "AN EARLIER PLAN", thumbnailUrl: null });
  });
});
