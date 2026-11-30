/**
 * How long a made image is kept after it's let go of: the screen draws on its
 * own thread, a frame or two behind, so one let go of may still be drawn by
 * the frame under way — and freeing it then breaks that frame. A second is
 * many frames' grace.
 */
const RETIRE_MS = 1000;

/** Frees something let go of once the screen can no longer be drawing it (`keptImages`'s `retire`). */
export function retireLater(dispose: () => void): void {
  setTimeout(dispose, RETIRE_MS);
}
