import { act, renderHook } from "@testing-library/react-native";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

import { useScrolling } from "@/hooks/use-scrolling";

/** A scroll event let go of at this speed (points a millisecond, as iOS reports it). */
const letGoAt = (y: number) =>
  ({
    nativeEvent: { velocity: { x: 0, y } },
  }) as unknown as NativeSyntheticEvent<NativeScrollEvent>;

describe("useScrolling", () => {
  it("is still before anything moves", async () => {
    const { result } = await renderHook(() => useScrolling());
    expect(result.current.scrolling).toBe(false);
  });

  it("is scrolling once a finger starts dragging the page", async () => {
    const { result } = await renderHook(() => useScrolling());
    await act(() => result.current.handlers.onScrollBeginDrag());
    expect(result.current.scrolling).toBe(true);
  });

  it("stops when the finger lets go without flicking", async () => {
    const { result } = await renderHook(() => useScrolling());
    await act(() => result.current.handlers.onScrollBeginDrag());
    await act(() => result.current.handlers.onScrollEndDrag(letGoAt(0)));
    expect(result.current.scrolling).toBe(false);
  });

  it("keeps scrolling while a flick coasts on", async () => {
    const { result } = await renderHook(() => useScrolling());
    await act(() => result.current.handlers.onScrollBeginDrag());
    await act(() => result.current.handlers.onScrollEndDrag(letGoAt(1.4)));
    expect(result.current.scrolling).toBe(true);
  });

  it("stops once the coast comes to rest", async () => {
    const { result } = await renderHook(() => useScrolling());
    await act(() => result.current.handlers.onScrollBeginDrag());
    await act(() => result.current.handlers.onScrollEndDrag(letGoAt(1.4)));
    await act(() => result.current.handlers.onMomentumScrollEnd());
    expect(result.current.scrolling).toBe(false);
  });
});
