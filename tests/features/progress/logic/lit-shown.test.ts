import { litShown } from "@/features/progress/logic/lit-shown";

describe("litShown", () => {
  it("is as far as it's done when there's nothing to light afresh", () => {
    expect(litShown(0.5, undefined, 0)).toBe(0.5);
  });

  it("starts from as far as it was lit before", () => {
    expect(litShown(0.5, 0.25, 0)).toBe(0.25);
  });

  it("lights on as far as its change has grown", () => {
    expect(litShown(0.5, 0.25, 0.5)).toBe(0.375);
  });

  it("ends as far as it's done", () => {
    expect(litShown(0.5, 0.25, 1)).toBe(0.5);
  });
});
