import CRACK_PLATES from "../data/crack-plates.json";
import PLATE_GRID from "../data/crack-plate-grid.json";
import { pieceTransform, seenAt } from "./plate-layout";

type Turn = { around: number; mirror: number; flip: number };
export type Bounds = { left: number; top: number; right: number; bottom: number };

/** Room round a piece past its grid's cells: a cell's width, and the shell's thickness. */
const MARGIN = 0.08;

/**
 * Where piece `index` (its place in `crack-plates.json`) lies on the screen
 * once the shell is open, against the opened radius round the planet's
 * middle: the box round every cell of the plate grid on it, moved and
 * swung as `pieceTransform` says, pushed aside as far as `push` — tight to
 * the piece, so its image holds no more than it must.
 */
export function pieceBounds(
  index: number,
  turn: Turn,
  spin: number,
  tilt: number,
  push: number,
  wide?: number,
): Bounds {
  const plate = CRACK_PLATES[index] ?? { grey: 0, x: 0, y: 0, z: 1, spread: 0 };
  const { rows, shift, pivot } = pieceTransform(plate, turn, spin, tilt, 1, push, wide);
  const bounds = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  const { width, height, cells } = PLATE_GRID;
  for (let row = 0; row < height; row += 1) {
    const lat = ((row + 0.5) / height - 0.5) * Math.PI;
    for (let column = 0; column < width; column += 1) {
      if (parseInt(cells[row * width + column] ?? "0", 36) !== index) continue;
      const lon = ((column + 0.5) / width - 0.5) * Math.PI * 2;
      const at = seenAt(
        { x: Math.cos(lat) * Math.sin(lon), y: Math.sin(lat), z: Math.cos(lat) * Math.cos(lon) },
        turn,
        spin,
        tilt,
      );
      const v = [at.x - pivot[0], at.y - pivot[1], at.z - pivot[2]];
      const x =
        (rows[0] ?? 0) * (v[0] ?? 0) + (rows[1] ?? 0) * (v[1] ?? 0) + (rows[2] ?? 0) * (v[2] ?? 0);
      const y =
        (rows[3] ?? 0) * (v[0] ?? 0) + (rows[4] ?? 0) * (v[1] ?? 0) + (rows[5] ?? 0) * (v[2] ?? 0);
      const sx = x + pivot[0] + shift[0];
      const sy = y + pivot[1] + shift[1];
      bounds.left = Math.min(bounds.left, sx);
      bounds.right = Math.max(bounds.right, sx);
      bounds.top = Math.min(bounds.top, sy);
      bounds.bottom = Math.max(bounds.bottom, sy);
    }
  }
  if (!Number.isFinite(bounds.left)) {
    const x = pivot[0] + shift[0];
    const y = pivot[1] + shift[1];
    return { left: x, top: y, right: x, bottom: y };
  }
  return {
    left: bounds.left - MARGIN,
    top: bounds.top - MARGIN,
    right: bounds.right + MARGIN,
    bottom: bounds.bottom + MARGIN,
  };
}
