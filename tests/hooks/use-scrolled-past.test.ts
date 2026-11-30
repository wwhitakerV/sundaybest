import { renderHook } from "@testing-library/react-native";
import type * as React from "react";
import type { SharedValue } from "react-native-reanimated";

import { useScrolledPast } from "@/hooks/use-scrolled-past";

// The UI thread's reaction, run as React renders: read now, told when it changes.
jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual<object>("react-native-reanimated"),
  runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
  useAnimatedReaction: <T>(read: () => T, react: (now: T, before: T | null) => void) => {
    const { useEffect, useRef } = jest.requireActual<typeof React>("react");
    const now = read();
    const before = useRef<T | null>(null);
    useEffect(() => {
      react(now, before.current);
      before.current = now;
    });
  },
}));

const scrolledTo = (y: number) => ({ value: y, get: () => y }) as unknown as SharedValue<number>;

describe("useScrolledPast", () => {
  it("is false while the page is above the line", async () => {
    const { result } = await renderHook(() => useScrolledPast(scrolledTo(100), 500));
    expect(result.current).toBe(false);
  });

  it("is true once the page has scrolled past the line", async () => {
    const { result } = await renderHook(() => useScrolledPast(scrolledTo(600), 500));
    expect(result.current).toBe(true);
  });
});
