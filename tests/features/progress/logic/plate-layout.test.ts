import {
  PLATE_REACH,
  openedScale,
  pieceTransform,
  seenAt,
  spreadFor,
} from "@/features/progress/logic/plate-layout";

type Vec = [number, number, number];

const PLATE = { grey: 8, x: 0.3, y: 0.2, z: 0.93 };
const TURN = { around: 0.25, mirror: 1, flip: 1 };
const TILT = -Math.PI / 4;

const rows = (matrix: readonly number[]): [Vec, Vec, Vec] => [
  [matrix[0] ?? 0, matrix[1] ?? 0, matrix[2] ?? 0],
  [matrix[3] ?? 0, matrix[4] ?? 0, matrix[5] ?? 0],
  [matrix[6] ?? 0, matrix[7] ?? 0, matrix[8] ?? 0],
];
const dot = (a: readonly number[], b: readonly number[]) =>
  (a[0] ?? 0) * (b[0] ?? 0) + (a[1] ?? 0) * (b[1] ?? 0) + (a[2] ?? 0) * (b[2] ?? 0);
/** Every number of `actual` within a billionth of `expected`'s. */
function expectNear(actual: readonly number[], expected: readonly number[]) {
  expect(actual).toHaveLength(expected.length);
  expected.forEach((value, index) => expect(actual[index]).toBeCloseTo(value, 9));
}
const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot((a[0] ?? 0) - (b[0] ?? 0), (a[1] ?? 0) - (b[1] ?? 0), (a[2] ?? 0) - (b[2] ?? 0));

describe("pieceTransform", () => {
  it("leaves a piece just where it was while the shell is closed", () => {
    const piece = pieceTransform(PLATE, TURN, 0.4, TILT, 0, 0);
    expectNear(piece.rows, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
    expectNear(piece.shift, [0, 0, 0]);
  });

  it("moves a piece out along the way it lies", () => {
    const piece = pieceTransform(PLATE, TURN, 0.4, TILT, 1, 0);
    const at = seenAt(PLATE, TURN, 0.4, TILT);
    const out = Math.hypot(...piece.shift);
    expect(out).toBeGreaterThan(0.2);
    expect(dot(piece.shift, [at.x, at.y, at.z]) / out).toBeCloseTo(1, 9);
  });

  it("turns a piece rigidly, about a hinge through its own middle", () => {
    const piece = pieceTransform(PLATE, TURN, 0.4, TILT, 1, 0);
    const [a, b, c] = rows(piece.rows);
    for (const row of [a, b, c]) expect(Math.hypot(...row)).toBeCloseTo(1, 9);
    expect(dot(a, b)).toBeCloseTo(0, 9);
    expect(dot(b, c)).toBeCloseTo(0, 9);
    const at = seenAt(PLATE, TURN, 0.4, TILT);
    expectNear(piece.pivot, [at.x, at.y, at.z]);
  });

  it("swings a piece open further the further the shell has broken", () => {
    const tilt = (opened: number) => {
      const [, , [, , zz]] = rows(pieceTransform(PLATE, TURN, 0.4, TILT, opened, 0).rows);
      return Math.acos(Math.min(1, zz));
    };
    expect(tilt(1)).toBeGreaterThan(tilt(0.5));
    expect(tilt(0.5)).toBeGreaterThan(0);
  });

  it("moves smoothly as the planet turns: no jump from one moment to the next", () => {
    for (let spin = 0; spin < Math.PI * 2; spin += 0.02) {
      const now = pieceTransform(PLATE, TURN, spin, TILT, 1, 0);
      const next = pieceTransform(PLATE, TURN, spin + 0.02, TILT, 1, 0);
      expect(distance(now.rows, next.rows)).toBeLessThan(0.1);
      expect(distance(now.shift, next.shift)).toBeLessThan(0.05);
    }
  });

  it("swings each piece about its own hinge, so pieces don't all swing alike", () => {
    const one = pieceTransform(PLATE, TURN, 0.4, TILT, 1, 0);
    const other = pieceTransform({ ...PLATE, grey: 16 }, TURN, 0.4, TILT, 1, 0);
    expect(distance(one.rows, other.rows)).toBeGreaterThan(0.1);
  });
});

describe("seenAt", () => {
  const turn = { around: 0, mirror: 1, flip: 1 };

  it("sees a plate at the middle of the map facing you, unturned", () => {
    expect(seenAt({ x: 0, y: 0, z: 1 }, turn, 0, 0).z).toBeCloseTo(1, 9);
  });

  it("turns a plate with the planet", () => {
    expect(seenAt({ x: 0, y: 0, z: 1 }, turn, Math.PI / 2, 0).x).toBeCloseTo(1, 9);
  });
});

describe("pieceTransform's push", () => {
  it("moves a piece in the cross's way aside across the screen, never nearer the eye", () => {
    const still = pieceTransform(PLATE, TURN, 0.4, TILT, 1, 0);
    const pushed = pieceTransform(PLATE, TURN, 0.4, TILT, 1, 0.5);
    expect(pushed.shift[2]).toBeCloseTo(still.shift[2], 9);
    const across = Math.hypot(pushed.shift[0] - still.shift[0], pushed.shift[1] - still.shift[1]);
    expect(across).toBeCloseTo(0.5, 9);
  });

  it("moves it away from the middle, where the cross stands", () => {
    const still = pieceTransform(PLATE, TURN, 0.4, TILT, 1, 0);
    const pushed = pieceTransform(PLATE, TURN, 0.4, TILT, 1, 0.5);
    const from = (piece: typeof still) =>
      Math.hypot(piece.pivot[0] + piece.shift[0], piece.pivot[1] + piece.shift[1]);
    expect(from(pushed)).toBeGreaterThan(from(still));
  });

  it("swings it further, more nearly edge-on to the eye", () => {
    const swung = (push: number) => {
      const [, , [, , zz]] = rows(pieceTransform(PLATE, TURN, 0.4, TILT, 1, push).rows);
      return Math.acos(Math.min(1, zz));
    };
    expect(swung(0.5)).toBeGreaterThan(swung(0));
  });

  it("pushes it only as far as the shell has opened", () => {
    const closed = pieceTransform(PLATE, TURN, 0.4, TILT, 0, 0.5);
    expectNear(closed.shift, [0, 0, 0]);
  });
});

describe("openedScale", () => {
  it("draws the whole ball at its own size", () => {
    expect(openedScale(0)).toBe(1);
  });

  it("only ever reaches further as it opens: its pieces never pull back in", () => {
    const reach = Array.from(
      { length: 101 },
      (_, k) => openedScale(k / 100) * (1 + PLATE_REACH * (k / 100)),
    );
    reach.slice(1).forEach((value, k) => expect(value).toBeGreaterThan(reach[k] ?? 0));
  });

  it("rests open a little wider than the ball, never far past where it stood", () => {
    const reach = openedScale(1) * (1 + PLATE_REACH);
    expect(reach).toBeGreaterThan(1.05);
    expect(reach).toBeLessThanOrEqual(1.2);
  });
});

describe("a wider spread, where the page has room", () => {
  it("moves each piece further across, and no further up or down", () => {
    const even = pieceTransform(PLATE, TURN, 0.4, TILT, 1, 0);
    const wide = pieceTransform(PLATE, TURN, 0.4, TILT, 1, 0, 1.2);
    expect(wide.shift[0]).toBeCloseTo((even.shift[0] ?? 0) * 1.2);
    expect(wide.shift[1]).toBeCloseTo(even.shift[1] ?? 0);
  });

  it("spreads no wider where the page has no room to spare", () => {
    expect(spreadFor(200, 220)).toBe(1);
  });

  it("spreads a fifth wider at most, however much room there is", () => {
    expect(spreadFor(200, 1000)).toBe(1.2);
  });

  it("spreads as wide as the room allows, between", () => {
    expect(spreadFor(200, 240)).toBeGreaterThan(1);
    expect(spreadFor(200, 240)).toBeLessThan(1.2);
  });
});
