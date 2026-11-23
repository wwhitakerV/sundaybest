import { studyDaySchema } from "@/core/api/contracts";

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

describe("studyDaySchema's journey", () => {
  const faculty = (name: string) => ({
    faculty: name,
    pointId: "p1",
    transition: null,
    question: `What does ${name} ask?`,
    answer: "The sermon teaches this.",
    reflection: null,
    commitment: "Do one thing today.",
  });
  const journey = {
    pointIds: ["p1"],
    alsoReferenced: [],
    readingPointIds: [["p1"]],
    faculties: ["see", "hear", "understand", "do", "speak", "examine"].map(faculty),
    ending: [],
  };

  const stage = {
    moment: { startSeconds: 135, endSeconds: 202, label: "The damage", listenFor: "Listen for what sin damages." },
    options: [{ label: "Friendships", response: "The sermon speaks to this." }],
    choices: [],
    starter: null,
    scripture: { reference: "Genesis 3:6", phraseBSB: "she took the fruit", phraseKJV: null },
  };

  it("reads a plan written before the stages as having no stage and no ending", () => {
    const parsed = studyDaySchema.parse(studyDay({ journey }));
    expect(parsed.journey?.faculties[0]?.stage).toBeNull();
    expect(parsed.journey?.closing).toBeNull();
  });

  it("keeps a plan's written commitment from before the stages", () => {
    const parsed = studyDaySchema.parse(studyDay({ journey }));
    expect(parsed.journey?.faculties[0]?.commitment).toBe("Do one thing today.");
  });

  it("keeps a stage's moment, options and verse", () => {
    const faculties = journey.faculties.map((entry) => ({ ...entry, commitment: null, stage }));
    const parsed = studyDaySchema.parse(studyDay({ journey: { ...journey, faculties } }));
    expect(parsed.journey?.faculties[0]?.stage).toMatchObject(stage);
  });

  it("reads a stage written before its interactions as having no steps, phrases or closings", () => {
    const faculties = journey.faculties.map((entry) => ({ ...entry, commitment: null, stage }));
    const parsed = studyDaySchema.parse(studyDay({ journey: { ...journey, faculties } }));
    expect(parsed.journey?.faculties[0]?.stage).toMatchObject({ steps: [], phrases: [], scale: null });
  });

  it("keeps Hear's steps, Understand's phrases, Do's actions and Examine's closings", () => {
    const interactions = {
      steps: ["First he names it.", "Then he shows the cost.", "Then he calls for a turn."],
      phrases: [{ phraseBSB: "she took", phraseKJV: null, relation: "supports", response: "Desire became action." }],
      choices: [{ action: "Write it down.", response: "Naming it is the start." }],
      scale: { notYet: "Start here.", beginning: "Keep going.", practicing: "Stay with it." },
    };
    const faculties = journey.faculties.map((entry) => ({ ...entry, commitment: null, stage: { ...stage, ...interactions } }));
    const parsed = studyDaySchema.parse(studyDay({ journey: { ...journey, faculties } }));
    expect(parsed.journey?.faculties[0]?.stage).toMatchObject(interactions);
  });

  it("keeps the example's shape: See's own lines, Do's how-to, Examine's positions, and no intro", () => {
    const shaped = {
      options: [{ label: "Every part", line: "My thoughts, words, and actions.", response: "Sin affects what you think.\n\nExamine your heart." }],
      phrases: [{ phraseBSB: "unless you change", phraseKJV: null, response: "Jesus commanded change.\n\nReceive it.\n\nFollow Him." }],
      choices: [{ action: "Serve someone privately.", howTo: "Meet a need without announcing it." }],
      scale: { notYet: "Confess your pride.", beginning: "Now resist it.", practicing: "Continue serving." },
      positions: { notYet: "I become resentful.", beginning: "I recognize my pride.", practicing: "I'm learning to serve." },
    };
    const faculties = journey.faculties.map((entry) => ({ ...entry, answer: null, commitment: null, stage: { ...stage, ...shaped } }));
    const parsed = studyDaySchema.parse(studyDay({ journey: { ...journey, faculties } }));
    expect(parsed.journey?.faculties[0]?.answer).toBeNull();
    expect(parsed.journey?.faculties[0]?.stage).toMatchObject({ ...shaped, phrases: [{ ...shaped.phrases[0], relation: null }], choices: [{ ...shaped.choices[0], response: null }] });
  });

  it("reads a stage written before the example's shape as having no lines, how-to or positions", () => {
    const faculties = journey.faculties.map((entry) => ({ ...entry, commitment: null, stage }));
    const parsed = studyDaySchema.parse(studyDay({ journey: { ...journey, faculties } }));
    expect(parsed.journey?.faculties[0]?.stage).toMatchObject({ options: [{ line: null }], positions: null });
  });

  it("reads Do's actions written as plain text as actions without a response", () => {
    const faculties = journey.faculties.map((entry) => ({ ...entry, commitment: null, stage: { ...stage, choices: ["Write it down."] } }));
    const parsed = studyDaySchema.parse(studyDay({ journey: { ...journey, faculties } }));
    expect(parsed.journey?.faculties[0]?.stage?.choices).toEqual([{ action: "Write it down.", howTo: null, response: null }]);
  });

  it("refuses a closing for a position the scale doesn't have", () => {
    const scale = { notYet: "Start here.", beginning: "Keep going.", fully: "Done." };
    const faculties = journey.faculties.map((entry) => ({ ...entry, stage: { ...stage, scale } }));
    expect(studyDaySchema.safeParse(studyDay({ journey: { ...journey, faculties } })).success).toBe(false);
  });

  it("keeps how the day closes", () => {
    const closing = { line: "One line to remember.", nextQuestion: null };
    const parsed = studyDaySchema.parse(studyDay({ journey: { ...journey, closing } }));
    expect(parsed.journey?.closing).toEqual(closing);
  });

  it("refuses a moment that ends before it starts", () => {
    const moment = { ...stage.moment, startSeconds: 90, endSeconds: 60 };
    const faculties = journey.faculties.map((entry) => ({ ...entry, stage: { ...stage, moment } }));
    expect(studyDaySchema.safeParse(studyDay({ journey: { ...journey, faculties } })).success).toBe(
      false,
    );
  });

  it("refuses a stage with more than three options", () => {
    const options = Array.from({ length: 4 }, () => stage.options[0]);
    const faculties = journey.faculties.map((entry) => ({ ...entry, stage: { ...stage, options } }));
    expect(studyDaySchema.safeParse(studyDay({ journey: { ...journey, faculties } })).success).toBe(
      false,
    );
  });

  it("keeps each stage's verse in the reader's translation", () => {
    const stageVerses = [{ reference: "Genesis 3:6", translation: "NIV", verses: [{ number: 6, text: "When the woman saw…" }], cacheAllowed: false }];
    expect(studyDaySchema.parse(studyDay({ journey, stageVerses })).stageVerses).toEqual(stageVerses);
  });

  it("reads a study day cached before stage verses existed as having none", () => {
    expect(studyDaySchema.parse(studyDay({ journey })).stageVerses).toEqual([]);
  });

  it("reads a study day saved before faculties existed as having none", () => {
    expect(studyDaySchema.parse(studyDay()).journey).toBeNull();
  });

  it("keeps the day's six faculties in order", () => {
    const parsed = studyDaySchema.parse(studyDay({ journey }));
    expect(parsed.journey?.faculties.map((entry) => entry.faculty)).toEqual([
      "see",
      "hear",
      "understand",
      "do",
      "speak",
      "examine",
    ]);
  });

  it("refuses a journey listing more points than a plan can hold", () => {
    const pointIds = Array.from({ length: 61 }, (_, i) => `p${i}`);
    expect(studyDaySchema.safeParse(studyDay({ journey: { ...journey, pointIds } })).success).toBe(
      false,
    );
  });

  it("refuses a journey without all six faculties", () => {
    const short = { ...journey, faculties: journey.faculties.slice(0, 5) };
    expect(studyDaySchema.safeParse(studyDay({ journey: short })).success).toBe(false);
  });
});

describe("studyDaySchema's interactive progress", () => {
  it("reads a study day saved before faculties were finished as having none, and no focus", () => {
    const parsed = studyDaySchema.parse(studyDay());
    expect(parsed.progress.finishedFaculties).toEqual([]);
    expect(parsed.focus).toBeNull();
  });

  it("keeps the faculties finished and the day's focus", () => {
    const base = studyDay();
    const parsed = studyDaySchema.parse({
      ...base,
      focus: "Explore what sin produces.",
      progress: { ...base.progress, finishedFaculties: ["see", "hear"] },
    });
    expect(parsed.progress.finishedFaculties).toEqual(["see", "hear"]);
    expect(parsed.focus).toBe("Explore what sin produces.");
  });

  it("refuses a faculty that isn't one of the six", () => {
    const base = studyDay();
    expect(
      studyDaySchema.safeParse({ ...base, progress: { ...base.progress, finishedFaculties: ["smell"] } })
        .success,
    ).toBe(false);
  });
});
