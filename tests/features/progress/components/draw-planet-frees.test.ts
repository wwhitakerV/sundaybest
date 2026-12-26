import type { SkCanvas, SkImage } from "@shopify/react-native-skia";

import CRACK_PLATES from "@/features/progress/data/crack-plates.json";
import type { PieceSprite } from "@/features/progress/components/draw-hovering";
import { drawPlanet, type PlanetMoment } from "@/features/progress/components/draw-planet";
import { buildPlanetLook } from "@tests/factories/planet-look";

/**
 * Skia as a ledger: everything a frame makes is a stand-in that's counted
 * (`mockMade`), so a test can see whether each one was handed to the frame's
 * bin to be freed — left over, the garbage collector frees it on its own
 * thread while the screen's drawing, and the app goes down.
 */
const mockMade: object[] = [];
jest.mock("@shopify/react-native-skia", () => {
  const host = (counted: boolean): object => {
    const self: object = new Proxy(
      { dispose: () => undefined },
      {
        get: (target, key) => {
          if (key === "dispose") return target.dispose;
          if (key === "then") return undefined;
          if (key === "width" || key === "height") return () => 10;
          if (key === "detach" || (typeof key === "string" && key.startsWith("make"))) {
            return () => host(true);
          }
          return () => self;
        },
      },
    );
    if (counted) mockMade.push(self);
    return self;
  };
  const factory = (): unknown =>
    new Proxy(() => host(true), {
      get: (_target, key) => (key === "then" ? undefined : () => host(true)),
    });
  const skia = new Proxy(
    {},
    {
      get: (_target, key) => {
        if (key === "XYWHRect") {
          return (x: number, y: number, width: number, height: number) => ({ x, y, width, height });
        }
        if (key === "Color") return () => Float32Array.of(1, 0, 0, 1);
        // Made once, as the app starts, and kept: never a frame's.
        if (key === "RuntimeEffect") return { Make: () => host(false) };
        return factory();
      },
    },
  );
  const anyEnum = new Proxy({}, { get: () => 0 });
  return new Proxy(
    {},
    { get: (_target, key) => (key === "Skia" ? skia : key === "__esModule" ? true : anyEnum) },
  );
});

const canvas = new Proxy({}, { get: () => () => undefined }) as unknown as SkCanvas;
/** A loaded image: what's made from it for a frame (a shader of it) is counted too. */
const image = (): SkImage =>
  ({
    width: () => 10,
    height: () => 10,
    makeShaderOptions: () => {
      const shader = { dispose: () => undefined };
      mockMade.push(shader);
      return shader;
    },
  }) as unknown as SkImage;

function aFrame(over: Partial<PlanetMoment> = {}): PlanetMoment {
  return {
    bin: [],
    spin: 1,
    breath: 0.5,
    drift: 0.5,
    grow: 1,
    burst: 1,
    now: 9000,
    cross: { rise: 1, fade: 1 },
    ...over,
  };
}

/** How many of what the frame made were never put in its bin. */
const leftOver = (frame: PlanetMoment) =>
  mockMade
    .filter((made) => !frame.bin.includes(made as { dispose: () => void }))
    .map(() => "left over");

beforeEach(() => {
  mockMade.length = 0;
});

describe("drawPlanet frees everything it makes for a frame", () => {
  it("as a finished plan's planet rests open, its pieces hovering round the cross", () => {
    const sprite: PieceSprite = {
      image: image(),
      index: 0,
      left: 0,
      top: 0,
      width: 10,
      height: 10,
      z: 1,
    };
    const look = buildPlanetLook({
      plates: CRACK_PLATES,
      openedFrom: 1,
      openedTo: 1,
      brokeAt: 1,
      restsAt: 0,
      sprites: [sprite],
      crossArt: image(),
      mistImage: image(),
    });
    const frame = aFrame();

    drawPlanet(canvas, 0, 0, 200, 1, look, frame);

    expect(leftOver(frame)).toHaveLength(0);
  });

  it("as a plan's planet turns whole, its edge lit part of the way", () => {
    const frame = aFrame();

    drawPlanet(canvas, 0, 0, 200, 0.4, buildPlanetLook(), frame);

    expect(leftOver(frame)).toHaveLength(0);
  });

  it("as its shell breaks open, drawn live with the simple cross", () => {
    const look = buildPlanetLook({
      plates: CRACK_PLATES,
      openedFrom: 0,
      openedTo: 1,
      brokeAt: 1,
      crossStyle: "latin",
      mistImage: image(),
    });
    const frame = aFrame({ burst: 0.6 });

    drawPlanet(canvas, 0, 0, 200, 1, look, frame);

    expect(leftOver(frame)).toHaveLength(0);
  });
});
