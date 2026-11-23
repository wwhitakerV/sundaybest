import { Skia, TileMode, type SkCanvas } from "@shopify/react-native-skia";

import { gainLift, skyNow } from "../logic/rise-feel";
import { RISE, type RiseGame } from "../logic/rise-rules";
import type { Look } from "./draw-balloon";
import { paintOf } from "./draw-paint";

/**
 * RISE's payoffs: each saved pair's time kept springing up off it, drawn by
 * `drawRise`; and the atmosphere's sky, deepening as balloons are saved into
 * it — drawn only into a poster, which is one picture (on screen the sky is
 * `RiseSky`). Worklets.
 */

/**
 * Time kept, rising off a saved pair: how far it rises, from when it starts
 * to fade (a share of its life), its plus — drawn, as the face has none —
 * as a share of the face's size, and the room after it.
 */
const GAIN = { above: 10, rise: 44, fadeFrom: 0.6, plus: 0.5, bar: 0.12, room: 0.12 };

/** The atmosphere: its sky at the top, fading to nothing at the line — deeper with each balloon saved. */
export function drawAtmosphere(canvas: SkCanvas, game: RiseGame, look: Look): void {
  "worklet";
  const { width, lineY } = game.stage;
  if (lineY <= 0) return;
  const sky = Skia.Color(look.sky);
  const clear = Float32Array.from(sky);
  clear[3] = 0;
  const paint = Skia.Paint();
  paint.setShader(
    Skia.Shader.MakeLinearGradient(
      { x: 0, y: 0 },
      { x: 0, y: lineY },
      [sky, clear],
      null,
      TileMode.Clamp,
    ),
  );
  paint.setAlphaf(skyNow(game));
  canvas.drawRect(Skia.XYWHRect(0, 0, width, lineY), paint);
}

/**
 * Each saved pair's "+2.9s", over its balloon's top as it crosses: popping to
 * size and springing up off it (`gainLift`), then fading.
 */
export function drawGains(canvas: SkCanvas, game: RiseGame, look: Look): void {
  "worklet";
  const font = look.font;
  if (!font) return;
  const size = font.getSize();
  for (let i = 0; i < game.gains.length; i += 4) {
    const life = (game.time - game.gains[i + 2]!) / RISE.gainMs;
    if (life < 0 || life >= 1) continue;
    const words = `${(game.gains[i + 3]! / 1000).toFixed(1)}s`;
    const bounds = font.measureText(words);
    const plus = size * GAIN.plus;
    const b = game.balloons[game.gains[i]!];
    if (!b) continue;
    const top = b.y - (game.stage.balloonH / 2) * b.scale;
    const left = b.x - (plus + size * GAIN.room + bounds.width) / 2;
    const lift = gainLift(life);
    const baseline = top - GAIN.above - GAIN.rise * lift.rise;
    const paint = paintOf(look.gain, life < GAIN.fadeFrom ? 1 : (1 - life) / (1 - GAIN.fadeFrom));
    const middle = baseline - bounds.height / 2;
    const bar = size * GAIN.bar;
    // Popping to size about its own middle.
    canvas.save();
    canvas.translate(b.x, middle);
    canvas.scale(lift.scale, lift.scale);
    canvas.translate(-b.x, -middle);
    canvas.drawRect(Skia.XYWHRect(left, middle - bar / 2, plus, bar), paint);
    canvas.drawRect(Skia.XYWHRect(left + plus / 2 - bar / 2, middle - plus / 2, bar, plus), paint);
    canvas.drawText(words, left + plus + size * GAIN.room - bounds.x, baseline, paint, font);
    canvas.restore();
  }
}
