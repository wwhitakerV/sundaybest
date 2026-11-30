import { getPinLift } from "@/utils/layout/getPinLift";

describe("getPinLift", () => {
  it("leaves the bar in place until the section's end reaches it", () => {
    expect(getPinLift(1800, 1892)).toBe(0);
  });

  it("lifts the bar as far as the page has scrolled past that point", () => {
    expect(getPinLift(1900, 1892)).toBe(8);
  });
});
