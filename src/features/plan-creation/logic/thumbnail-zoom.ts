/** A picture's place on the screen, and how round its corners are. */
export type ZoomRect = { x: number; y: number; width: number; height: number; radius: number };

/**
 * Where a sermon's page shows its artwork as it opens: the page's width
 * inside its inset, 16:9, at the top of what scrolls (`SermonPreview`).
 */
export function previewArtRect(page: {
  pageWidth: number;
  inset: number;
  top: number;
  radius: number;
}): ZoomRect {
  const width = page.pageWidth - page.inset * 2;
  return { x: page.inset, y: page.top, width, height: (width * 9) / 16, radius: page.radius };
}

/** The artwork in flight, `t` of the way (0–1) from `from` to `to`: place, size and corners together. Worklet. */
export function flightFrame(from: ZoomRect, to: ZoomRect, t: number): ZoomRect {
  "worklet";
  const mix = (a: number, b: number) => a + (b - a) * t;
  return {
    x: mix(from.x, to.x),
    y: mix(from.y, to.y),
    width: mix(from.width, to.width),
    height: mix(from.height, to.height),
    radius: mix(from.radius, to.radius),
  };
}

/** Whether a picture's on the screen, any of it, and measured: only then does the zoom fly from it. */
export function isInView(rect: ZoomRect, screenHeight: number): boolean {
  return rect.width > 0 && rect.height > 0 && rect.y + rect.height > 0 && rect.y < screenHeight;
}
