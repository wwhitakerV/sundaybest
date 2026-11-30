import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";

/** The cross at the heart of a broken shell (`npm run build:cross` makes it from scripts/cross/cross.png). */
const ART = join(__dirname, "../../../assets/images/progress/cross.png");

describe("the cross's art", () => {
  it("has been made from its master", () => {
    expect(existsSync(ART)).toBe(true);
  });

  const png = existsSync(ART) ? PNG.sync.read(readFileSync(ART)) : null;
  const alpha = (x: number, y: number) =>
    (png?.data[(y * (png.width ?? 0) + x) * 4 + 3] ?? 0) / 255;

  it("is small enough to hold in memory, at the master's shape", () => {
    expect(png?.width).toBe(1024);
    expect(png?.height).toBe(1536);
  });

  it("keeps its clear ground and its solid cross", () => {
    expect(alpha(4, 4)).toBe(0);
    expect(alpha(512, 768)).toBe(1);
  });
});
