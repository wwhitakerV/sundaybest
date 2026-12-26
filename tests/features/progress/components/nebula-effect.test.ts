import type { SkCanvas, SkImage, SkShader } from "@shopify/react-native-skia";

import { drawSmokingMist } from "@/features/progress/components/mist-smoke-effect";
import { drawMist } from "@/features/progress/components/nebula-effect";
import { STILL_MIST } from "@/features/progress/logic/mist-smoke";

jest.mock("@/features/progress/components/mist-smoke-effect", () => ({
  drawSmokingMist: jest.fn(),
}));

const smoking = jest.mocked(drawSmokingMist);
const stillDrawn: unknown[] = [];
const canvas = new Proxy(
  {},
  {
    get: (_target, key) =>
      key === "drawImageRect" ? (...args: unknown[]) => stillDrawn.push(args) : () => undefined,
  },
) as unknown as SkCanvas;
const IMAGE = {} as SkImage;
const SHADER = {} as SkShader;

beforeEach(() => {
  smoking.mockClear();
  stillDrawn.length = 0;
});

describe("drawMist", () => {
  it("draws the still mist alone at rest", () => {
    drawMist(canvas, 100, 100, 50, IMAGE, 1, [], { smoke: STILL_MIST, shader: SHADER });

    expect(stillDrawn).toHaveLength(1);
    expect(smoking).not.toHaveBeenCalled();
  });

  it("draws the mist moving like smoke, as far as it's come alive", () => {
    const smoke = { stir: 1, blend: 1, seconds: 3, loosen: 0.1 };

    drawMist(canvas, 100, 100, 50, IMAGE, 1, [], { smoke, shader: SHADER });

    const [, centre, shader, given, strength] = smoking.mock.calls[0] ?? [];
    expect(centre).toEqual({ cx: 100, cy: 100, reach: 50 });
    expect(shader).toBe(SHADER);
    expect(given).toBe(smoke);
    expect(strength).toBe(1);
    expect(stillDrawn).toHaveLength(0);
  });

  it("fades between the still mist and the moving one as it settles", () => {
    const smoke = { stir: 1, blend: 0.4, seconds: 3, loosen: 0.1 };

    drawMist(canvas, 100, 100, 50, IMAGE, 1, [], { smoke, shader: SHADER });

    expect(stillDrawn).toHaveLength(1);
    expect(smoking.mock.calls[0]?.[4]).toBeCloseTo(0.4);
  });
});
