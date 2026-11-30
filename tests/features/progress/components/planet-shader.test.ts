import type { SkImage, SkShader } from "@shopify/react-native-skia";

import type { PlanetLook } from "@/features/progress/components/draw-planet";
import { PLANET_SKSL } from "@/features/progress/components/planet-effect";
import { planetShader } from "@/features/progress/components/planet-shader";

const mockMake = jest.fn();

jest.mock("@/features/progress/components/planet-effect", () => ({
  ...jest.requireActual<Record<string, unknown>>("@/features/progress/components/planet-effect"),
  PLANET_EFFECT: {
    makeShaderWithChildren: (...args: unknown[]): null => {
      mockMake(...args);
      return null;
    },
  },
}));

/** How many floats the shader's uniforms take, by their declarations: a shader child takes none. */
function declaredFloats(sksl: string): number {
  const sizes: Record<string, number> = { float: 1, float2: 2, float3: 3, float4: 4 };
  return [...sksl.matchAll(/^uniform (\w+) \w+;/gm)].reduce(
    (sum, [, type]) => sum + (type === undefined ? 0 : (sizes[type] ?? 0)),
    0,
  );
}

function declaredChildren(sksl: string): number {
  return [...sksl.matchAll(/^uniform shader \w+;/gm)].length;
}

const shader = {} as SkShader;
const LOOK: PlanetLook = {
  map: shader,
  reliefFrom: shader,
  reliefTo: shader,
  reliefWidth: 16,
  reliefHeight: 8,
  reliefUnscale: [1, 1, 1],
  reliefDepth: 12,
  textFrom: shader,
  textTo: shader,
  textWidth: 16,
  textHeight: 8,
  textDepth: 6,
  bandEast: [1, 0, 0],
  bandUp: [0, 1, 0],
  bandFront: [0, 0, 1],
  bandSign: 1,
  textSpan: 0.8,
  bandHalf: 0.16,
  cracks: shader,
  crackWidth: 2048,
  crackHeight: 1024,
  crackAround: 0,
  crackMirror: 1,
  crackFlip: 1,
  crackFrom: 0,
  crackTo: 0,
  glow: Float32Array.of(1, 0, 0, 1),
  mistImage: {} as SkImage,
  crossStyle: "ornate",
  crossArt: null,
  mist: shader,
  plates: [],
  openedFrom: 0,
  openedTo: 0,
  brokeAt: null,
  restsAt: null,
  pushes: [],
  spread: 1,
  sprites: null,
  mapWidth: 64,
  mapHeight: 32,
  red: Float32Array.of(1, 0, 0, 1),
  shadow: Float32Array.of(0, 0, 0, 0.1),
  shadowImage: null,
  surface: { bump: 0.35, ambient: 0.6, diffuse: 0.4, rim: 0.9, neutral: 0.6 },
};

describe("planetShader", () => {
  it("passes the shader exactly as many values as it declares, or the phone refuses to draw", () => {
    planetShader(
      LOOK,
      {
        bin: [],
        spin: 0,
        breath: 0,
        drift: 0,
        grow: 1,
        burst: 1,
        now: 0,
        cross: { rise: 1, fade: 1 },
      },
      50,
      50,
      50,
      -1,
      0,
    );
    const [uniforms, children] = mockMake.mock.calls[0] as [number[], unknown[]];
    expect(uniforms).toHaveLength(declaredFloats(PLANET_SKSL));
    expect(children).toHaveLength(declaredChildren(PLANET_SKSL));
  });
});

describe("PLANET_SKSL", () => {
  // A piece from the ball's far side faced away from the eye before it moved: the square root
  // of how much it faced is no number at all, and the phone draws that flat white.
  it("darkens a piece's rim by the way it faces now, never by the root of where it first faced", () => {
    expect(PLANET_SKSL).not.toMatch(/sqrt\(\s*z\s*\)/);
  });
});
