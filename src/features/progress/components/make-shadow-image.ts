import { BlurStyle, Skia, type SkColor, type SkImage } from "@shopify/react-native-skia";

import { PLANET_SHADOW, SHADOW_PAD } from "./draw-planet";

/**
 * A planet's soft shadow (`PLANET_SHADOW`), `size` across, blurred once into
 * an image at the screen's `density` with `SHADOW_PAD` of room round it —
 * drawn by `drawPlanet` every frame without blurring it again, which costs
 * more than anything else in the frame while the page scrolls. Null if it
 * can't be made; never on the UI thread.
 */
export function makeShadowImage(size: number, ink: SkColor, density: number): SkImage | null {
  const across = size + SHADOW_PAD * 2;
  const surface = Skia.Surface.MakeOffscreen(
    Math.ceil(across * density),
    Math.ceil(across * density),
    // In Display P3, as the planet's canvas is, so its tone isn't converted on the way.
    { colorSpace: "display-p3" },
  );
  if (!surface) return null;
  const canvas = surface.getCanvas();
  canvas.clear(Skia.Color("transparent"));
  canvas.scale(density, density);
  const paint = Skia.Paint();
  paint.setColor(ink);
  const blur = Skia.MaskFilter.MakeBlur(BlurStyle.Normal, PLANET_SHADOW.blur, true);
  paint.setMaskFilter(blur);
  canvas.drawOval(Skia.XYWHRect(SHADOW_PAD, SHADOW_PAD, size, size), paint);
  surface.flush();
  const snapshot = surface.makeImageSnapshot();
  const image = snapshot.makeNonTextureImage();
  snapshot.dispose();
  paint.dispose();
  blur.dispose();
  surface.dispose();
  return image;
}
