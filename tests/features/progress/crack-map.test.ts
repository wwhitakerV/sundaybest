import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";

import CRACK_PLATES from "@/features/progress/data/crack-plates.json";
import { CRACK_ATLAS } from "@/features/progress/logic/crack-atlas";

/**
 * The crack map the planet reads (`npm run build:cracks` bakes it from
 * scripts/cracks/crack-lines.png): checked against the layout the planet
 * reads it by (`CRACK_ATLAS`).
 */
const MAP = join(__dirname, "../../../assets/images/progress/crack-map.png");
const { width, mapHeight, rampRows, halfTop } = CRACK_ATLAS;
const half = width / 2;

function read() {
  const png = PNG.sync.read(readFileSync(MAP));
  const px = (x: number, y: number, channel = 0) =>
    (png.data[(y * png.width + x) * 4 + channel] ?? 0) / 255;
  return { width: png.width, height: png.height, px };
}

const map = existsSync(MAP) ? read() : null;
const near = (x: number, y: number) => map?.px(x, rampRows + y) ?? 0;
const opens = (x: number, y: number) => map?.px(x, halfTop + y) ?? 0;
const plate = (x: number, y: number) => map?.px(half + x, halfTop + y) ?? 0;

describe("the crack map", () => {
  it("has been baked from its line art", () => {
    expect(existsSync(MAP)).toBe(true);
  });

  it("is laid out as the planet reads it", () => {
    expect(map?.width).toBe(CRACK_ATLAS.width);
    expect(map?.height).toBe(CRACK_ATLAS.height);
  });

  it("is grey throughout, so colour management can't mix one value into another", () => {
    for (let y = 0; y < CRACK_ATLAS.height; y += 37) {
      for (let x = 0; x < width; x += 41) {
        expect(map?.px(x, y, 1)).toBe(map?.px(x, y, 0));
        expect(map?.px(x, y, 2)).toBe(map?.px(x, y, 0));
      }
    }
  });

  it("starts with a ramp of every grey, black to white, to undo a phone's bending of them", () => {
    expect(map?.px(0, 0)).toBe(0);
    expect(map?.px(width - 1, 0)).toBe(1);
    expect(map?.px(width / 2, 1)).toBeCloseTo(0.5, 2);
  });

  it("marks its cracks, a few hundredths of the surface, with a glow round them", () => {
    let cracked = 0;
    let glowing = 0;
    for (let y = 0; y < mapHeight; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const value = near(x, y);
        if (value >= 0.5) cracked += 1;
        else if (value > 0) glowing += 1;
      }
    }
    const all = (width * mapHeight) / 4;
    expect(cracked / all).toBeGreaterThan(0.01);
    expect(cracked / all).toBeLessThan(0.08);
    expect(glowing).toBeGreaterThan(cracked);
  });

  it("opens its cracks steadily over the whole of the plan", () => {
    const orders: number[] = [];
    for (let y = 0; y < mapHeight / 2; y += 1) {
      for (let x = 0; x < half; x += 1) if (near(x * 2, y * 2) >= 0.5) orders.push(opens(x, y));
    }
    const early = orders.filter((order) => order < 0.25).length / orders.length;
    const late = orders.filter((order) => order > 0.75).length / orders.length;
    expect(early).toBeGreaterThan(0.1);
    expect(late).toBeGreaterThan(0.1);
  });

  it("divides the shell into plates enough to break it open evenly", () => {
    const plates = new Set<number>();
    for (let y = 0; y < mapHeight / 2; y += 2)
      for (let x = 0; x < half; x += 2) plates.add(Math.round(plate(x, y) * 255));
    plates.delete(0);
    expect(plates.size).toBeGreaterThanOrEqual(8);
    expect(plates.size).toBeLessThanOrEqual(CRACK_PLATES.length);
  });

  it("says which way each plate lies, for it to move out along as the shell breaks", () => {
    expect(CRACK_PLATES.length).toBeGreaterThanOrEqual(8);
    expect(CRACK_PLATES.length).toBeLessThanOrEqual(14);
    for (const { x, y, z } of CRACK_PLATES) expect(Math.hypot(x, y, z)).toBeCloseTo(1, 5);
  });

  it("gives each plate its own grey, as the map marks it", () => {
    const greys = CRACK_PLATES.map((entry) => entry.grey);
    expect(new Set(greys).size).toBe(greys.length);
    for (const grey of greys) expect(grey).toBeGreaterThan(0);
  });

  it("says how far each plate spreads from its middle, so it's drawn only where it can be", () => {
    for (const plate of CRACK_PLATES) {
      expect(plate.spread).toBeGreaterThan(0.1);
      expect(plate.spread).toBeLessThan(Math.PI);
    }
  });
});
