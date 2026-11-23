import { sheetRelease } from "@/utils/motion/sheetRelease";

describe("sheetRelease", () => {
  it("closes when let go past a quarter of the sheet", () => {
    expect(sheetRelease(120, 0, 400).closes).toBe(true);
  });

  it("closes on a flick down, however short the drag", () => {
    expect(sheetRelease(20, 900, 400).closes).toBe(true);
  });

  it("springs back on a short, slow drag, or a flick back up", () => {
    expect(sheetRelease(40, 100, 400).closes).toBe(false);
    expect(sheetRelease(200, -900, 400).closes).toBe(false);
  });

  it("goes on at the finger's own speed, never slower than a gentle push", () => {
    expect(sheetRelease(200, 1500, 400).velocity).toBe(1500);
    expect(sheetRelease(200, 0, 400).velocity).toBeGreaterThan(0);
  });
});
