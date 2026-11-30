import type { SculpturePart } from "@/entities/sculpture";
import { along, offsetPoints, turned, walk, type ReliefPoint } from "./relief-geometry";

const TAU = Math.PI * 2;

/** The relief laid out: its size, and pixels to a radian — the same both ways, so a formation keeps its shape. */
export type ReliefLayout = { width: number; height: number; scale: number };

/** The relief `width` pixels wide: the sphere's surface laid flat, half as tall as it's wide. */
export function reliefLayout(width: number): ReliefLayout {
  return { width, height: width / 2, scale: width / TAU };
}

/**
 * One crisp mark of height on the relief: a line `width` wide along its
 * points, or a shape filled within them; raised by `alpha` (0–1), adding to
 * whatever it's drawn over.
 */
export type ReliefMark = {
  kind: "stroke" | "fill";
  points: ReliefPoint[];
  closed: boolean;
  width: number;
  alpha: number;
};

/**
 * How far every formation spreads over the surface — its widths, reach and
 * rings — against the recipe's own sizes: twice, so a finished plan reads as
 * plainly changed from the bare plaster (tuned in the sculpture gallery).
 */
const SPREAD = 2;
/** Each plateau of a jagged piece, as a share of the one it stands on. */
const TIERS = [1, 0.62, 0.34];

/** A place on the sphere, on the relief: its longitude unwrapped, so a path runs on unbroken. */
function toRelief(layout: ReliefLayout, point: { lon: number; lat: number }): ReliefPoint {
  return {
    x: (point.lon / TAU + 0.5) * layout.width,
    y: (point.lat / Math.PI + 0.5) * layout.height,
  };
}

/** A line mark, never thinner than a pixel, however small the relief. */
function line(points: ReliefPoint[], width: number, alpha: number): ReliefMark {
  return { kind: "stroke", points, closed: false, width: Math.max(1, width), alpha };
}

function shardMarks(
  part: Extract<SculpturePart, { kind: "shard" }>,
  layout: ReliefLayout,
  scale: number,
) {
  const points = part.path.map((point) => toRelief(layout, point));
  const centre = points[0] ?? { x: 0, y: 0 };
  const { direction } = along(points, 1);
  const radius = part.radius * scale;
  return TIERS.slice(0, part.tiers).map((tier): ReliefMark => ({
    kind: "fill",
    closed: true,
    width: 0,
    alpha: 0.4 * part.height,
    points: part.corners.map((corner) => {
      // Drawn out along its line, then turned to lie along it.
      const out = turned(
        direction,
        Math.atan2(Math.sin(corner.angle), Math.cos(corner.angle) * part.stretch),
      );
      const reach =
        corner.reach *
        radius *
        tier *
        Math.hypot(Math.cos(corner.angle) * part.stretch, Math.sin(corner.angle));
      return { x: centre.x + out.x * reach, y: centre.y + out.y * reach };
    }),
  }));
}

function crestMarks(
  part: Extract<SculpturePart, { kind: "crest" }>,
  points: ReliefPoint[],
  scale: number,
) {
  const width = part.width * scale;
  const zigzag = walk(points, 0, part.teeth * 2 + 1).map((at) => at.point);
  const teeth = offsetPoints(
    zigzag,
    (index) => (index % 2 === 0 ? -1 : 1) * part.jag * width * 0.8,
  );
  return [
    line(points, width * 0.5, 0.3 * part.height),
    line(teeth, width * 0.6, 0.45 * part.height),
  ];
}

function foldMarks(
  part: Extract<SculpturePart, { kind: "fold" }>,
  points: ReliefPoint[],
  scale: number,
) {
  const width = part.width * scale * 1.2;
  const alpha = 0.4 * part.height;
  const branches = part.branches.map((branch) => {
    const { point, direction } = along(points, branch.at);
    const out = turned(direction, branch.side * branch.angle);
    const reach = branch.length * scale;
    // A gentle bow, as cloth folds, not a straight cut.
    const bow = turned(out, (branch.side * Math.PI) / 2);
    const bend = Array.from({ length: 6 }, (_, index) => {
      const t = index / 5;
      const sideways = reach * 0.25 * 4 * t * (1 - t);
      return {
        x: point.x + out.x * reach * t + bow.x * sideways,
        y: point.y + out.y * reach * t + bow.y * sideways,
      };
    });
    return line(bend, width, alpha);
  });
  return [line(points, width, alpha), ...branches];
}

function etchMarks(
  part: Extract<SculpturePart, { kind: "etch" }>,
  points: ReliefPoint[],
  scale: number,
) {
  const width = part.width * scale;
  const apart = part.apart * scale;
  const alpha = 0.35 * part.height;
  const offsets = Array.from(
    { length: part.lines },
    (_, index) => (index - (part.lines - 1) / 2) * apart,
  );
  const across = (part.lines * apart) / 2;
  /** Short ticks at even stations along the line, each turned by `angle` off it. */
  const ticks = (angle: number) =>
    walk(points, apart * 1.5, 3).map(({ point, direction }) => {
      const way = turned(direction, angle);
      return line(
        [
          { x: point.x - way.x * across, y: point.y - way.y * across },
          { x: point.x + way.x * across, y: point.y + way.y * across },
        ],
        width,
        alpha,
      );
    });
  switch (part.pattern) {
    case "lines":
      return offsets.map((by) => line(offsetPoints(points, by), width, alpha));
    case "hatch":
      return ticks(Math.PI / 2);
    case "cross":
      return [...ticks(Math.PI / 4), ...ticks(-Math.PI / 4)];
    case "zigzag": {
      const stations = walk(points, apart * 1.2, points.length + 1).map((at) => at.point);
      return offsets.map((by) =>
        line(
          offsetPoints(stations, (index) => by + (index % 2 === 0 ? -0.5 : 0.5) * apart),
          width,
          alpha,
        ),
      );
    }
  }
}

function contourMarks(
  part: Extract<SculpturePart, { kind: "contour" }>,
  points: ReliefPoint[],
  scale: number,
) {
  // Stacked bands, each a sharp step: where more overlap, it stands higher — terraces.
  return Array.from({ length: part.rings }, (_, index) =>
    line(points, 2 * (index + 2) * part.apart * scale, 0.15 * part.height),
  );
}

/**
 * A part's marks on the relief: what the drawing makes and what the
 * headroom is measured against, so the two can never drift apart. Every
 * mark is crisp — sharp edges, no blur — so the formations read as cut,
 * etched and raised, not smudged.
 */
export function partMarks(part: SculpturePart, layout: ReliefLayout): ReliefMark[] {
  // Sizes only: where each part sits on the sphere is the recipe's, unscaled.
  const scale = layout.scale * SPREAD;
  const points = part.path.map((point) => toRelief(layout, point));
  switch (part.kind) {
    case "shard":
      return shardMarks(part, layout, scale);
    case "crest":
      return crestMarks(part, points, scale);
    case "fold":
      return foldMarks(part, points, scale);
    case "etch":
      return etchMarks(part, points, scale);
    case "contour":
      return contourMarks(part, points, scale);
  }
}
