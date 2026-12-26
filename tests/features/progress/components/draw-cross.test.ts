import type { SkCanvas } from "@shopify/react-native-skia";

import { drawCross } from "@/features/progress/components/draw-cross";
import { CROSS_ENTRANCE } from "@/features/progress/logic/cross-entrance";

// Skia stands in as nothing, as everywhere under Jest.
jest.mock("@shopify/react-native-skia", () => {
  const noop: unknown = new Proxy(() => undefined, {
    get: (_target, key) =>
      key === "then" ? undefined : key === Symbol.toPrimitive ? () => 0 : noop,
    apply: () => noop,
  });
  return new Proxy({}, { get: () => noop });
});

const calls: [string, unknown[]][] = [];
const canvas = new Proxy(
  {},
  {
    get:
      (_target, key) =>
      (...args: unknown[]) =>
        calls.push([String(key), args]),
  },
) as unknown as SkCanvas;
const named = (name: string) => calls.filter(([key]) => key === name).map(([, args]) => args);
const LATIN = { crossStyle: "latin" as const, crossArt: null, glow: Float32Array.of(1, 0, 0, 1) };

beforeEach(() => {
  calls.length = 0;
});

describe("drawCross", () => {
  it("draws nothing before it starts to fade in", () => {
    drawCross(canvas, 50, 60, 100, LATIN, [], { rise: 0, fade: 0 });
    expect(named("drawPath")).toHaveLength(0);
  });

  it("stands lower while it's rising", () => {
    drawCross(canvas, 50, 60, 100, LATIN, [], { rise: 0.5, fade: 1 });
    expect(named("translate")[0]).toEqual([50, 60 + 0.5 * CROSS_ENTRANCE.from * 100]);
  });

  it("stands at rest, whole, when no entrance is given", () => {
    drawCross(canvas, 50, 60, 100, LATIN, []);
    expect(named("translate")[0]).toEqual([50, 60]);
    expect(named("drawPath")).toHaveLength(1);
  });
});
