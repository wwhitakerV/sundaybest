import { completedStudyStepsSchema, studyDaySchema } from "@/core/api/contracts";

const ID = "00000000-0000-4000-8000-000000000001";

function studyDay(extra: Record<string, unknown> = {}) {
  return {
    id: ID,
    planId: ID,
    dayNumber: 1,
    reading: {
      title: "Grace is received",
      paragraphs: [{ heading: "Grace First", content: "Read this." }],
      sermonClip: null,
    },
    scripture: {
      id: ID,
      reference: "John 3:16",
      book: "John",
      chapter: 3,
      verseStart: 16,
      verseEnd: 16,
      translation: "BSB",
      verses: [{ number: 16, text: "Verse text." }],
      cacheAllowed: true,
    },
    reflectionPrompts: [],
    prayer: { id: ID, title: "Prayer", text: "Amen." },
    quickCheckId: null,
    progress: {
      status: "available",
      completedSteps: [],
      scheduledOn: null,
      startedAt: null,
      completedAt: null,
    },
    ...extra,
  };
}

describe("studyDaySchema", () => {
  it("reads a study day saved before a day read several passages as reading its own alone", () => {
    const day = studyDaySchema.parse(studyDay());
    expect(day.scriptures).toEqual([day.scripture]);
  });

  it("keeps every passage the day reads, its own first", () => {
    const own = studyDay().scripture;
    const psalm = { ...own, reference: "Psalm 23:1-6", book: "Psalms", chapter: 23, verseStart: 1, verseEnd: 6 };
    const day = studyDaySchema.parse(studyDay({ scriptures: [own, psalm] }));
    expect(day.scriptures.map(({ reference }) => reference)).toEqual(["John 3:16", "Psalm 23:1-6"]);
  });

  it("reads a study day saved before supporting Scripture existed as having none", () => {
    expect(studyDaySchema.parse(studyDay()).supportingScriptures).toEqual([]);
  });

  it("keeps supporting Scripture with its connection", () => {
    const supporting = {
      reference: "Romans 5:8",
      book: "Romans",
      chapter: 5,
      verseStart: 8,
      verseEnd: 8,
      connection: "God's love came first.",
      translation: "BSB",
      verses: [{ number: 8, text: "Verse text." }],
    };
    expect(
      studyDaySchema.parse(studyDay({ supportingScriptures: [supporting] })).supportingScriptures,
    ).toEqual([supporting]);
  });

  it("rejects supporting Scripture without a connection", () => {
    const supporting = {
      reference: "Romans 5:8",
      book: "Romans",
      chapter: 5,
      verseStart: 8,
      verseEnd: 8,
      translation: "BSB",
      verses: [{ number: 8, text: "Verse text." }],
    };
    expect(studyDaySchema.safeParse(studyDay({ supportingScriptures: [supporting] })).success).toBe(
      false,
    );
  });
});

describe("a day's reading", () => {
  const reading = (paragraphs: unknown) =>
    studyDaySchema.safeParse(
      studyDay({
        reading: { title: "Grace is received", paragraphs, sermonClip: null },
      }),
    );

  it("takes each paragraph with its heading", () => {
    expect(reading([{ heading: "Grace First", content: "Read this." }]).success).toBe(true);
  });

  it("takes a paragraph from a plan written before headings, with none", () => {
    expect(reading([{ heading: null, content: "Read this." }]).success).toBe(true);
  });

  it("refuses a paragraph that's bare text", () => {
    expect(reading(["Read this."]).success).toBe(false);
  });

  it("never carries a quote of the sermon, even from a server that sends one", () => {
    const parsed = studyDaySchema.parse(
      studyDay({
        reading: {
          title: "Grace is received",
          paragraphs: [{ heading: "Grace First", content: "Read this." }],
          sermonQuote: "the storm isnt telling you",
          sermonClip: null,
        },
      }),
    );
    expect(parsed.reading).not.toHaveProperty("sermonQuote");
  });
});

describe("a day's completed steps", () => {
  it("reads any of them done, Reflect skipped, in the study's order", () => {
    expect(completedStudyStepsSchema.safeParse(["read", "scripture", "pray"]).success).toBe(true);
  });

  it("refuses them out of the study's order", () => {
    expect(completedStudyStepsSchema.safeParse(["pray", "read"]).success).toBe(false);
  });

  it("refuses one listed twice", () => {
    expect(completedStudyStepsSchema.safeParse(["read", "read"]).success).toBe(false);
  });
});
