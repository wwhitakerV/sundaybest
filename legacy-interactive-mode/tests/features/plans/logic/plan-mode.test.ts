import { hasInteractive, planModeOf } from "@/features/plans/logic/plan-mode";
import { aPlan } from "@tests/factories/api-plans";

describe("hasInteractive", () => {
  it("is true for a plan whose days carry faculties", () => {
    expect(hasInteractive(aPlan({ interactive: true }))).toBe(true);
  });

  it("is false for a plan made before faculties", () => {
    expect(hasInteractive(aPlan())).toBe(false);
  });
});

describe("planModeOf", () => {
  it("opens a plan with faculties on its board when no mode has been picked", () => {
    expect(planModeOf(aPlan({ interactive: true }), undefined)).toBe("interactive");
  });

  it("keeps the mode the reader picked", () => {
    expect(planModeOf(aPlan({ interactive: true }), "reader")).toBe("reader");
  });

  it("opens a plan made before faculties in the Reader, whatever was picked", () => {
    expect(planModeOf(aPlan(), "interactive")).toBe("reader");
  });
});
