import { FAB_SPRING } from "@/ui/organisms/tab-bar/use-tab-bar-raise";

describe("the floating button's spring", () => {
  // Left to overshoot, it popped up past its place as the tabs opened — a
  // second bounce beside the tabs' own.
  it("lands dead still as it comes back, so only the tabs bounce", () => {
    expect(FAB_SPRING.overshootClamping).toBe(true);
  });
});
