import type { SermonPoint } from "./journey.js";

/**
 * The transcript blocks a day's points are made in: each point's block up to
 * the next point the sermon makes, the last running to the sermon's end. These
 * are the day's own part of the sermon; no stage may draw on another day's.
 */
export function dayBlocks(pointIds: readonly string[], points: readonly SermonPoint[], blockCount: number): number[] {
  const placed = points.filter((point) => point.block !== null).sort((a, b) => a.block! - b.block!);
  const blocks = new Set<number>();
  for (const point of placed.filter((one) => pointIds.includes(one.id))) {
    const next = placed.find((other) => other.block! > point.block!);
    const end = next ? next.block! - 1 : blockCount;
    for (let block = point.block!; block <= end; block++) blocks.add(block);
  }
  return [...blocks].sort((a, b) => a - b);
}
