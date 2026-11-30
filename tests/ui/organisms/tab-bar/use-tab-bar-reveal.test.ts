// RNTL's own renderHook: this hook needs no providers.
import { renderHook } from "@testing-library/react-native";
import type * as React from "react";

import { useTabBarReveal } from "@/ui/organisms/tab-bar/use-tab-bar-reveal";

// Its spring lands at once, and the UI thread's reaction runs as React renders.
jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual<object>("react-native-reanimated"),
  runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
  withDelay: (_ms: number, value: unknown) => value,
  withSpring: (to: number) => to,
  withTiming: (to: number) => to,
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

describe("useTabBarReveal", () => {
  it("says when it has risen into place", async () => {
    const onUp = jest.fn();
    const { rerender } = await renderHook(
      ({ shown }: { shown: boolean }) => useTabBarReveal(shown, onUp),
      {
        initialProps: { shown: true },
      },
    );
    await rerender({ shown: true });
    expect(onUp).toHaveBeenCalledTimes(1);
  });

  it("says nothing while it's hidden", async () => {
    const onUp = jest.fn();
    const { rerender } = await renderHook(
      ({ shown }: { shown: boolean }) => useTabBarReveal(shown, onUp),
      {
        initialProps: { shown: false },
      },
    );
    await rerender({ shown: false });
    expect(onUp).not.toHaveBeenCalled();
  });
});
