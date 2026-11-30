// RNTL's own renderHook: this hook needs no providers.
import type { SkImage } from "@shopify/react-native-skia";
import { renderHook } from "@testing-library/react-native";

import { makeShadowImage } from "@/features/progress/components/make-shadow-image";
import { useShadowImage } from "@/features/progress/hooks/use-shadow-image";

jest.mock("@/features/progress/components/make-shadow-image", () => ({
  makeShadowImage: jest.fn(),
}));

const make = jest.mocked(makeShadowImage);
const dispose = jest.fn();
const INK = Float32Array.of(0, 0, 0, 0.12);

beforeEach(() => {
  make.mockReset();
  make.mockImplementation(() => ({ dispose }) as unknown as SkImage);
  dispose.mockClear();
});

describe("useShadowImage", () => {
  it("draws the shadow once, not every frame", async () => {
    const { rerender } = await renderHook(
      ({ size }: { size: number }) => useShadowImage(size, INK),
      {
        initialProps: { size: 300 },
      },
    );
    await rerender({ size: 300 });
    expect(make).toHaveBeenCalledTimes(1);
  });

  it("draws it again for a planet of another size", async () => {
    const { rerender } = await renderHook(
      ({ size }: { size: number }) => useShadowImage(size, INK),
      {
        initialProps: { size: 300 },
      },
    );
    await rerender({ size: 200 });
    expect(make).toHaveBeenCalledTimes(2);
  });

  it("lets the old one go once it can no longer be drawn", async () => {
    jest.useFakeTimers({ advanceTimers: true });
    const { rerender } = await renderHook(
      ({ size }: { size: number }) => useShadowImage(size, INK),
      {
        initialProps: { size: 300 },
      },
    );
    await rerender({ size: 200 });
    jest.runAllTimers();
    expect(dispose).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it("lets it go when its planet goes", async () => {
    jest.useFakeTimers({ advanceTimers: true });
    const { unmount } = await renderHook(() => useShadowImage(300, INK));
    await unmount();
    jest.runAllTimers();
    expect(dispose).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });

  it("has none for a planet with no size yet", async () => {
    const { result } = await renderHook(() => useShadowImage(0, INK));
    expect(result.current).toBeNull();
  });
});
