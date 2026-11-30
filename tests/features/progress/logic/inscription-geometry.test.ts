import { BAND_LATS, inscriptionGeometry } from "@/features/progress/logic/inscription-geometry";

describe("inscriptionGeometry", () => {
  const geometry = inscriptionGeometry({ width: 3072, letters: 150, lines: 3, advance: 0.6 });

  it("sets a line's letters to run exactly once round", () => {
    expect(geometry.size * 0.6 * 150).toBeCloseTo(3072, 6);
  });

  it("keeps its pixels as wide as they're tall, so letters keep their shape", () => {
    const acrossPerRadian = 3072 / (Math.PI * 2);
    const downPerRadian = geometry.height / (geometry.span * 2);
    expect(downPerRadian).toBeCloseTo(acrossPerRadian, 6);
  });

  it("holds every band whole, with room above and below", () => {
    for (const lat of BAND_LATS) {
      expect(Math.abs(lat) + geometry.bandHalf).toBeLessThan(geometry.span);
    }
  });

  it("puts each band's middle where its latitude says", () => {
    expect(geometry.yOf(0)).toBeCloseTo(geometry.height / 2, 6);
    expect(geometry.yOf(-geometry.span)).toBeCloseTo(0, 6);
  });
});
