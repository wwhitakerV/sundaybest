import type { SkCanvas, SkImage } from "@shopify/react-native-skia";

import CRACK_PLATES from "@/features/progress/data/crack-plates.json";
import type { PieceSprite } from "@/features/progress/components/draw-hovering";
import { drawCross } from "@/features/progress/components/draw-cross";
import { drawPlanet, type PlanetMoment } from "@/features/progress/components/draw-planet";
import { planetShader } from "@/features/progress/components/planet-shader";
import { pieceDrift } from "@/features/progress/logic/piece-hover";
import { buildPlanetLook } from "@tests/factories/planet-look";

// Skia stands in as nothing, as everywhere under Jest — but for its rectangles, which say where
// a piece's image is drawn.
jest.mock("@shopify/react-native-skia", () => {
  const noop: unknown = new Proxy(() => undefined, {
    get: (_target, key) =>
      key === "then" ? undefined : key === Symbol.toPrimitive ? () => 0 : noop,
    apply: () => noop,
  });
  const rect = (x: number, y: number, width: number, height: number) => ({ x, y, width, height });
  const skia = new Proxy({}, { get: (_target, key) => (key === "XYWHRect" ? rect : noop) });
  return new Proxy({}, { get: (_target, key) => (key === "Skia" ? skia : noop) });
});
jest.mock("@/features/progress/components/planet-effect", () => ({
  ...jest.requireActual<Record<string, unknown>>("@/features/progress/components/planet-effect"),
  PLANET_EFFECT: {},
}));
jest.mock("@/features/progress/components/planet-shader", () => ({ planetShader: jest.fn() }));
jest.mock("@/features/progress/components/draw-cross", () => ({ drawCross: jest.fn() }));

const shade = jest.mocked(planetShader);
const cross = jest.mocked(drawCross);
const drawn: number[][] = [];
const canvas = new Proxy(
  {},
  {
    get: (_target, key) =>
      key === "drawImageRectOptions"
        ? (_image: unknown, _from: unknown, to: { x: number; y: number }) =>
            drawn.push([to.x, to.y])
        : () => undefined,
  },
) as unknown as SkCanvas;

const moment = (over: Partial<PlanetMoment> = {}): PlanetMoment => ({
  bin: [],
  spin: 1,
  breath: 0.9,
  drift: 0.1,
  grow: 1,
  burst: 1,
  now: 0,
  cross: { rise: 1, fade: 1 },
  ...over,
});
const OPEN = buildPlanetLook({ plates: CRACK_PLATES, openedFrom: 1, openedTo: 1, brokeAt: 1 });
const sprite: PieceSprite = {
  image: { width: () => 10, height: () => 10 } as unknown as SkImage,
  index: 3,
  left: -20,
  top: 5,
  width: 10,
  height: 10,
  z: 1,
};

beforeEach(() => {
  cross.mockClear();
  shade.mockReset();
  drawn.length = 0;
});

describe("drawPlanet, broken open", () => {
  it("draws its pieces in a held light, as their resting images are, so the hand-over can't show", () => {
    drawPlanet(canvas, 0, 0, 200, 1, OPEN, moment());
    expect(shade).toHaveBeenCalled();
    shade.mock.calls.forEach(([, drawnAt]) =>
      expect(drawnAt).toMatchObject({ breath: 0.5, drift: 0.5 }),
    );
  });

  it("starts its pieces' hover from where they came to rest, never mid-drift", () => {
    const look = { ...OPEN, sprites: [sprite], restsAt: 5000 };
    drawPlanet(canvas, 0, 0, 200, 1, look, moment({ now: 5000 }));
    expect(drawn).toEqual([[100 + sprite.left, 100 + sprite.top]]);
  });

  it("hovers its pieces once they've eased in", () => {
    const look = { ...OPEN, sprites: [sprite], restsAt: 0 };
    drawPlanet(canvas, 0, 0, 200, 1, look, moment({ now: 7300 }));
    const [[x = 0, y = 0] = []] = drawn;
    expect(Math.hypot(x - (100 + sprite.left), y - (100 + sprite.top))).toBeGreaterThan(0.1);
  });
});

describe("drawPlanet, its pieces drawn live", () => {
  it("drifts them just as their resting images drift, so handing over to those can't move them", () => {
    const [now, restsAt] = [9000, 5000];
    drawPlanet(canvas, 0, 0, 200, 1, { ...OPEN, restsAt }, moment({ now }));
    // Where each piece's light is centred: the planet's middle, moved by that piece's drift.
    const at = shade.mock.calls.map(([, , cx, cy]) => [cx - 100, cy - 100]);
    const drifts = CRACK_PLATES.map((_, index) => pieceDrift(index, now, restsAt));
    const sorted = (points: number[][]) =>
      // Rounded to a millionth of a point, a negative zero read as zero.
      points
        .map(([x = 0, y = 0]) =>
          [x, y].map((v) => (v + 0).toFixed(6).replace("-0.000000", "0.000000")).join(),
        )
        .sort();
    expect(sorted(at)).toEqual(sorted(drifts));
    expect(drifts.some(([x = 0, y = 0]) => Math.hypot(x, y) > 0.1)).toBe(true);
  });
});

describe("drawPlanet, each frame", () => {
  it("hands over every shader it makes, to be freed once the frame is recorded", () => {
    const made = [{ dispose: jest.fn() }, { dispose: jest.fn() }];
    let next = 0;
    shade.mockImplementation(() => made[next++ % 2] as never);
    const frame = moment();
    drawPlanet(canvas, 0, 0, 200, 1, OPEN, frame);
    made.forEach((shader) => expect(frame.bin).toContain(shader));
  });

  it("hands over the closed planet's shader too", () => {
    const made = { dispose: jest.fn() };
    shade.mockImplementation(() => made as never);
    const frame = moment();
    drawPlanet(canvas, 0, 0, 200, 1, buildPlanetLook(), frame);
    expect(frame.bin).toContain(made);
  });
});

describe("drawPlanet, the cross", () => {
  const rising = { rise: 0.4, fade: 0.3 };

  it("rises into view as the shell bursts", () => {
    const look = { ...OPEN, openedFrom: 0, openedTo: 1 };
    drawPlanet(canvas, 0, 0, 200, 1, look, moment({ burst: 0.6, cross: rising }));
    expect(cross.mock.calls[0]?.[6]).toEqual(rising);
  });

  it("keeps rising once the pieces are resting images", () => {
    const look = { ...OPEN, sprites: [sprite], restsAt: 0 };
    drawPlanet(canvas, 0, 0, 200, 1, look, moment({ cross: rising }));
    expect(cross.mock.calls[0]?.[6]).toEqual(rising);
  });
});
