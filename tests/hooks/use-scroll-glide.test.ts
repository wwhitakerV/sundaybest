import { renderHook } from "@testing-library/react-native";
import { act } from "react";

import { useScrollGlide } from "@/hooks/use-scroll-glide";

let mockReduceMotion = false;
jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual<object>("react-native-reanimated"),
  useReducedMotion: () => mockReduceMotion,
}));

function fakeScroller() {
  return { current: { scrollTo: jest.fn<void, [{ y: number; animated: boolean }]>() } };
}

/** Where it was last scrolled to. */
function lastY(scroller: ReturnType<typeof fakeScroller>) {
  return scroller.current.scrollTo.mock.calls.at(-1)?.[0].y;
}

describe("useScrollGlide", () => {
  beforeEach(() => {
    mockReduceMotion = false;
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("glides there over its whole duration, not at once", async () => {
    const scroller = fakeScroller();
    const { result } = await renderHook(() => useScrollGlide(scroller, 600));

    act(() => result.current(0, 800));
    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(lastY(scroller)).toBeGreaterThan(0);
    expect(lastY(scroller)).toBeLessThan(800);
  });

  it("ends exactly where it was sent", async () => {
    const scroller = fakeScroller();
    const { result } = await renderHook(() => useScrollGlide(scroller, 600));

    act(() => result.current(0, 800));
    act(() => {
      jest.advanceTimersByTime(700);
    });

    expect(lastY(scroller)).toBe(800);
  });

  it("goes straight there under Reduce Motion", async () => {
    mockReduceMotion = true;
    const scroller = fakeScroller();
    const { result } = await renderHook(() => useScrollGlide(scroller, 600));

    act(() => result.current(0, 800));

    expect(scroller.current.scrollTo).toHaveBeenCalledWith({ y: 800, animated: false });
  });
});
