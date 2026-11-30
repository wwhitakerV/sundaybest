import { BURST, burstShape } from "@/features/progress/logic/burst-shape";

const at = (count: number) => Array.from({ length: count + 1 }, (_, k) => k / count);

describe("burstShape", () => {
  it("starts whole and ends open, still and ringless", () => {
    expect(burstShape(0)).toEqual({ strain: 0, opened: 0, ring: 0 });
    const end = burstShape(1);
    expect(end.strain).toBeCloseTo(0);
    expect(end.opened).toBeCloseTo(1);
    expect(end.ring).toBeCloseTo(1);
  });

  it("holds outside the burst", () => {
    expect(burstShape(-1)).toEqual(burstShape(0));
    expect(burstShape(2)).toEqual(burstShape(1));
  });

  it("strains before it breaks, still closed, then lets go", () => {
    expect(burstShape(BURST.strain).strain).toBeCloseTo(1);
    expect(burstShape(BURST.strain).opened).toBe(0);
    expect(burstShape(BURST.strain + 0.15).strain).toBe(0);
  });

  it("only ever opens further, never past open: it never comes back together", () => {
    const opened = at(200).map((t) => burstShape(t).opened);
    opened.slice(1).forEach((value, k) => expect(value).toBeGreaterThanOrEqual(opened[k] ?? 0));
    expect(Math.max(...opened)).toBeLessThanOrEqual(1);
  });

  it("pops: most of the way open early, then slowing into place", () => {
    const early = BURST.strain + (1 - BURST.strain) * 0.25;
    expect(burstShape(early).opened).toBeGreaterThan(0.6);
  });

  it("sends its ring out at once, and the ring is gone well before the end", () => {
    const rings = at(200).map((t) => burstShape(t).ring);
    rings.slice(1).forEach((ring, k) => expect(ring).toBeGreaterThanOrEqual(rings[k] ?? 0));
    expect(burstShape(BURST.strain).ring).toBe(0);
    expect(burstShape(0.65).ring).toBe(1);
  });
});
