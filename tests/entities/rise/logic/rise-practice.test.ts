import { isPracticeDone } from "@/entities/rise/logic/rise-practice";

describe("isPracticeDone", () => {
  it("isn't known until both the moment and the results are", () => {
    expect(isPracticeDone(null, 0)).toBeNull();
    expect(isPracticeDone(false, undefined)).toBeNull();
  });

  it("is done once the practice round's been had", () => {
    expect(isPracticeDone(true, 0)).toBe(true);
  });

  it("is done for anyone who's played a real day, practice or not", () => {
    expect(isPracticeDone(false, 3)).toBe(true);
  });

  it("isn't done for a first-timer", () => {
    expect(isPracticeDone(false, 0)).toBe(false);
  });
});
