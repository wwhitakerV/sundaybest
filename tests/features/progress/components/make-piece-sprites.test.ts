import { makePieceSprites } from "@/features/progress/components/make-piece-sprites";
import CRACK_PLATES from "@/features/progress/data/crack-plates.json";
import { buildPlanetLook } from "@tests/factories/planet-look";

const mockOffscreen = jest.fn();

// Skia stands in as nothing, as everywhere under Jest — but for its off-screen canvases, which
// say how they're made.
jest.mock("@shopify/react-native-skia", () => {
  const noop: unknown = new Proxy(() => undefined, {
    get: (_target, key) =>
      key === "then" ? undefined : key === Symbol.toPrimitive ? () => 0 : noop,
    apply: () => noop,
  });
  const surfaces = {
    MakeOffscreen: (...args: unknown[]): unknown => {
      mockOffscreen(...args);
      return noop;
    },
  };
  const skia = new Proxy({}, { get: (_target, key) => (key === "Surface" ? surfaces : noop) });
  return new Proxy({}, { get: (_target, key) => (key === "Skia" ? skia : noop) });
});
jest.mock("@/features/progress/components/planet-shader", () => ({
  planetShader: () => ({ dispose: () => undefined }),
}));

describe("makePieceSprites", () => {
  it("makes each piece's image in the screen's own colours, so it shows as the live piece did", () => {
    makePieceSprites(buildPlanetLook({ plates: CRACK_PLATES.slice(0, 2) }), 1, 100, 3);
    expect(mockOffscreen).toHaveBeenCalledTimes(2);
    mockOffscreen.mock.calls.forEach(([, , options]) =>
      expect(options).toEqual({ colorSpace: "display-p3" }),
    );
  });
});
