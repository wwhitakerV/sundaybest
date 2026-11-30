import { grownParts, sculptureRecipe, type SculpturePart } from "@/entities/sculpture";
import { partMarks, reliefLayout, type ReliefMark } from "@/features/progress/logic/relief-marks";

const PLAN = "00000000-0000-4000-8000-0000000003e8";
const STEPS = ["read", "scripture", "pray", "reflect", "quickCheck"] as const;
const LAYOUT = reliefLayout(2048);

/** Every part of a finished seven-day plan. */
const PARTS = grownParts(
  // Marks enough that every kind of part, and every pattern, is there to sample.
  sculptureRecipe({ planId: PLAN, lengthDays: 7, version: 1, marks: 350 }),
  Object.fromEntries(Array.from({ length: 7 }, (_, i) => [i + 1, STEPS])),
);

function first<Kind extends SculpturePart["kind"]>(
  kind: Kind,
  where: (part: Extract<SculpturePart, { kind: Kind }>) => boolean = () => true,
): Extract<SculpturePart, { kind: Kind }> {
  const found = PARTS.find(
    (part): part is Extract<SculpturePart, { kind: Kind }> =>
      part.kind === kind && where(part as never),
  );
  if (!found) throw new Error(`no ${kind} in the plan`);
  return found;
}

/** How far a mark's furthest point is from the middle of all its points. */
function extent(mark: ReliefMark): number {
  const cx = mark.points.reduce((sum, p) => sum + p.x, 0) / mark.points.length;
  const cy = mark.points.reduce((sum, p) => sum + p.y, 0) / mark.points.length;
  return Math.max(...mark.points.map((p) => Math.hypot(p.x - cx, p.y - cy)));
}

/** A two-point mark's direction, in radians, folded into a half turn. */
function heading(mark: ReliefMark): number {
  const [a, b] = mark.points;
  return (Math.atan2((b?.y ?? 0) - (a?.y ?? 0), (b?.x ?? 0) - (a?.x ?? 0)) + Math.PI) % Math.PI;
}

describe("partMarks", () => {
  it("raises a jagged piece as stepped plateaus, each inside the one below", () => {
    const shard = first("shard", (part) => part.tiers >= 2);
    const marks = partMarks(shard, LAYOUT);
    expect(marks).toHaveLength(shard.tiers);
    expect(marks.every((mark) => mark.kind === "fill" && mark.closed)).toBe(true);
    for (let tier = 1; tier < marks.length; tier += 1) {
      expect(extent(marks[tier] as ReliefMark)).toBeLessThan(extent(marks[tier - 1] as ReliefMark));
    }
  });

  it("gives a jagged piece one corner for each of its outline's", () => {
    const shard = first("shard");
    expect(partMarks(shard, LAYOUT)[0]?.points).toHaveLength(shard.corners.length);
  });

  it("draws a ridge's teeth back and forth across its line", () => {
    const crest = first("crest");
    const teeth = partMarks(crest, LAYOUT).find((mark) => mark.points.length > crest.path.length);
    expect(teeth?.points.length).toBeGreaterThanOrEqual(crest.teeth * 2);
  });

  it("etches hatching as short ticks across its line", () => {
    const marks = partMarks(
      first("etch", (part) => part.pattern === "hatch"),
      LAYOUT,
    );
    expect(marks.length).toBeGreaterThanOrEqual(3);
    expect(marks.every((mark) => mark.points.length === 2)).toBe(true);
  });

  it("etches cross-hatching both ways", () => {
    const marks = partMarks(
      first("etch", (part) => part.pattern === "cross"),
      LAYOUT,
    );
    const ways = new Set(marks.map((mark) => Math.round(heading(mark) * 4)));
    expect(ways.size).toBeGreaterThanOrEqual(2);
  });

  it("etches zigzags as lines that turn back and forth", () => {
    const etch = first("etch", (part) => part.pattern === "zigzag");
    const marks = partMarks(etch, LAYOUT);
    expect(marks).toHaveLength(etch.lines);
    for (const mark of marks) expect(mark.points.length).toBeGreaterThan(etch.path.length);
  });

  it("etches lines as parallel strokes along the part", () => {
    const etch = first("etch", (part) => part.pattern === "lines");
    expect(partMarks(etch, LAYOUT)).toHaveLength(etch.lines);
  });

  it("terraces a Quick Check in one band for each ring, each wider than the last", () => {
    const contour = first("contour");
    const marks = partMarks(contour, LAYOUT);
    expect(marks).toHaveLength(contour.rings);
    for (let ring = 1; ring < marks.length; ring += 1) {
      expect(marks[ring]?.width ?? 0).toBeGreaterThan(marks[ring - 1]?.width ?? 0);
    }
  });

  it("bows each fold out from its line", () => {
    const fold = first("fold");
    expect(partMarks(fold, LAYOUT)).toHaveLength(fold.branches.length + 1);
  });

  it("never draws a mark thinner than a pixel, however small the relief", () => {
    const widths = PARTS.flatMap((part) =>
      partMarks(part, reliefLayout(512)).flatMap((mark) =>
        mark.kind === "stroke" ? [mark.width] : [],
      ),
    );
    expect(Math.min(...widths)).toBeGreaterThanOrEqual(1);
  });
});
