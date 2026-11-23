import type { GenerationBarView } from "@/features/plan-creation/logic/generation-bar";
import { nextHeldView } from "@/features/plan-creation/logic/held-view";

const ready: GenerationBarView = { kind: "ready", id: "g1", planId: "p1", title: "Grace" };
const building: GenerationBarView = { kind: "building", id: "g1", percent: 40, more: 0 };

describe("nextHeldView", () => {
  it("keeps the ready plan when its build is taken off the bar while the sheet is open", () => {
    expect(nextHeldView(ready, null)).toBe(ready);
  });

  it("keeps the same view when the bar's view says the same thing", () => {
    expect(nextHeldView(ready, { ...ready })).toBe(ready);
  });

  it("moves on when the build moves on", () => {
    expect(nextHeldView(building, ready)).toBe(ready);
    expect(nextHeldView(building, { ...building, percent: 60 })).toEqual({
      ...building,
      percent: 60,
    });
  });

  it("shows nothing only when it never had anything to show", () => {
    expect(nextHeldView(null, null)).toBeNull();
  });
});
