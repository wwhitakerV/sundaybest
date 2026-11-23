import { opensOnPractice } from "@/features/rise/logic/practice-entry";

describe("opensOnPractice", () => {
  it("opens on the practice when Home's How to play asks", () => {
    expect(opensOnPractice({ intro: "how-to-play", practiceDone: true })).toBe(true);
  });

  it("opens on it every time until the practice round's done", () => {
    expect(opensOnPractice({ intro: null, practiceDone: false })).toBe(true);
  });

  it("doesn't once learned, or before it's known", () => {
    expect(opensOnPractice({ intro: null, practiceDone: true })).toBe(false);
    expect(opensOnPractice({ intro: null, practiceDone: null })).toBe(false);
  });
});
