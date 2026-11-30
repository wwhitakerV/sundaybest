import { useRisePoster } from "@/entities/rise/ui/use-rise-poster";
import { renderHook } from "@tests/helpers/render";

/** What the poster's drawing held, and whether each was let go of. */
const mockFreed: string[] = [];

// Only what making a poster touches: a surface that says when it, and its picture, are let go of.
jest.mock("@shopify/react-native-skia", () => {
  const image = {
    encodeToBase64: () => "cG9zdGVy",
    dispose: () => mockFreed.push("image"),
  };
  const surface = {
    getCanvas: () => ({}),
    flush: () => undefined,
    makeImageSnapshot: () => image,
    dispose: () => mockFreed.push("surface"),
  };
  return {
    Skia: { Surface: { Make: () => surface }, Color: () => Float32Array.of(0, 0, 0, 1) },
    ImageFormat: { PNG: 4 },
    useFont: () => null,
  };
});

jest.mock("@/entities/rise/ui/draw-poster", () => ({
  POSTER: { story: { width: 1080, height: 1920, band: 400 } },
  drawPoster: () => undefined,
}));

jest.mock("@/entities/rise/ui/use-rise-look", () => ({ useRiseLook: () => ({}) }));

describe("useRisePoster", () => {
  it("lets go of what it drew the poster on, once it's made, so sharing never piles up memory", async () => {
    const { result } = await renderHook(() => useRisePoster());
    const poster = result.current({} as never, "story", {
      score: "6",
      time: "0:30",
      label: ["DAY 35"],
    });
    expect(poster).toBe("cG9zdGVy");
    expect(mockFreed.sort()).toEqual(["image", "surface"]);
  });
});
