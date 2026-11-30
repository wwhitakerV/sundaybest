import { bandFrame, type Vector } from "@/features/progress/logic/band-frame";

const TILT = -Math.PI / 4;

function apply(matrix: readonly number[], v: Vector): Vector {
  const m = (row: number, col: number) => matrix[row * 3 + col] ?? 0;
  return {
    x: m(0, 0) * v.x + m(0, 1) * v.y + m(0, 2) * v.z,
    y: m(1, 0) * v.x + m(1, 1) * v.y + m(1, 2) * v.z,
    z: m(2, 0) * v.x + m(2, 1) * v.y + m(2, 2) * v.z,
  };
}

const AXES: Vector[] = [
  { x: 0, y: 1, z: 0 },
  { x: 0.6, y: 0, z: 0.8 },
  { x: -0.48, y: 0.6, z: -0.64 },
  { x: 0, y: 0, z: 1 },
];

describe("bandFrame", () => {
  it.each(AXES)("turns the bands' axis upright (%o)", (axis) => {
    const { toBand } = bandFrame(axis, TILT);
    const up = apply(toBand, axis);
    expect(up.x).toBeCloseTo(0, 9);
    expect(up.y).toBeCloseTo(1, 9);
    expect(up.z).toBeCloseTo(0, 9);
  });

  it.each(AXES)("turns back exactly as it turns (%o)", (axis) => {
    const { toBand, fromBand } = bandFrame(axis, TILT);
    const there = { x: 0.2, y: -0.3, z: 0.93 };
    const back = apply(fromBand, apply(toBand, there));
    expect(back.x).toBeCloseTo(there.x, 9);
    expect(back.y).toBeCloseTo(there.y, 9);
    expect(back.z).toBeCloseTo(there.z, 9);
  });

  it.each(AXES.slice(0, 3))("slides its letters against the surface's turn (%o)", (axis) => {
    const { fromBand, toBand, sign } = bandFrame(axis, TILT);
    // At the front of the ball: which way the surface goes, and which way the letters go.
    const front = apply(toBand, { x: 0, y: 0, z: 1 });
    const lon = Math.atan2(front.x, front.z);
    const east = { x: Math.cos(lon), y: 0, z: -Math.sin(lon) };
    const letters = apply(fromBand, { x: -sign * east.x, y: 0, z: -sign * east.z });
    const surface = { x: Math.cos(TILT), y: Math.sin(TILT), z: 0 };
    expect(letters.x * surface.x + letters.y * surface.y + letters.z * surface.z).toBeLessThan(0);
  });
});
