import { studyDayCacheable } from "@/core/api/study-day-cache";

import { aPlan, aStudyDay } from "../../factories/api-plans";

const verse = (cacheAllowed: boolean) => ({
  reference: "Genesis 3:6",
  translation: "NIV" as const,
  verses: [{ number: 6, text: "When the woman saw…" }],
  cacheAllowed,
});

describe("studyDayCacheable", () => {
  const day = aStudyDay(aPlan(), 1);

  it("keeps a day on the phone when its passage allows it and it has no stage verses", () => {
    expect(studyDayCacheable({ day })).toBe(true);
  });

  it("keeps a day on the phone when its passage and every stage verse allow it", () => {
    expect(studyDayCacheable({ day: { ...day, stageVerses: [verse(true)] } })).toBe(true);
  });

  it("never keeps a day whose stage verse the licence won't let the phone keep", () => {
    expect(studyDayCacheable({ day: { ...day, stageVerses: [verse(true), verse(false)] } })).toBe(false);
  });

  it("never keeps a day whose passage the licence won't let the phone keep", () => {
    expect(studyDayCacheable({ day: { ...day, scripture: { ...day.scripture, cacheAllowed: false } } })).toBe(false);
  });
});
