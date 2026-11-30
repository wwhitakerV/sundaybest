// RNTL's own renderHook: this hook needs no providers, and the helper's Expo Router testing
// library would put its own Reanimated mock over this one.
import type { SkPicture } from "@shopify/react-native-skia";
import { renderHook } from "@testing-library/react-native";
import type * as ReactModule from "react";
import type { SharedValue } from "react-native-reanimated";

import { useFreedPictures } from "@/features/progress/hooks/use-freed-pictures";

// The reaction runs as the UI thread would: after each render, with what it read and read before.
jest.mock("react-native-reanimated", () => {
  const { useEffect, useRef } = jest.requireActual<typeof ReactModule>("react");
  return {
    ...jest.requireActual<object>("react-native-reanimated"),
    useAnimatedReaction: <T>(read: () => T, react: (now: T, before: T | null) => void) => {
      const now = read();
      const before = useRef<T | null>(null);
      useEffect(() => {
        if (now !== before.current) react(now, before.current);
        before.current = now;
      });
    },
  };
});

/** A frame's picture, and whether it's been freed. */
function frame() {
  const dispose = jest.fn();
  return { picture: { dispose } as unknown as SkPicture, dispose };
}
const showing = (shown: SkPicture) => ({ get: () => shown }) as unknown as SharedValue<SkPicture>;

describe("useFreedPictures", () => {
  it("frees a frame's picture once two newer ones have replaced it", async () => {
    const frames = [frame(), frame(), frame()];
    const { rerender } = await renderHook(
      ({ at }: { at: number }) => useFreedPictures(showing(frames[at]?.picture as SkPicture)),
      { initialProps: { at: 0 } },
    );
    await rerender({ at: 1 });
    await rerender({ at: 2 });
    expect(frames[0]?.dispose).toHaveBeenCalledTimes(1);
  });

  it("never frees the picture on screen, or the one just before it", async () => {
    const frames = [frame(), frame(), frame()];
    const { rerender } = await renderHook(
      ({ at }: { at: number }) => useFreedPictures(showing(frames[at]?.picture as SkPicture)),
      { initialProps: { at: 0 } },
    );
    await rerender({ at: 1 });
    await rerender({ at: 2 });
    expect(frames[1]?.dispose).not.toHaveBeenCalled();
    expect(frames[2]?.dispose).not.toHaveBeenCalled();
  });

  it("frees its last two pictures once it's gone and the screen can no longer draw them", async () => {
    jest.useFakeTimers();
    const frames = [frame(), frame(), frame()];
    // One shared value through it all, as the planet's is, showing each frame in turn.
    let at = 0;
    const picture = { get: () => frames[at]?.picture } as unknown as SharedValue<SkPicture>;
    const { rerender, unmount } = await renderHook(
      ({ frameAt }: { frameAt: number }) => {
        at = frameAt;
        useFreedPictures(picture);
      },
      { initialProps: { frameAt: 0 } },
    );
    await rerender({ frameAt: 1 });
    await rerender({ frameAt: 2 });
    await unmount();
    expect(frames[2]?.dispose).not.toHaveBeenCalled();

    jest.runAllTimers();

    expect(frames[1]?.dispose).toHaveBeenCalledTimes(1);
    expect(frames[2]?.dispose).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
