import { renderHook } from "@testing-library/react-native";
import type * as React from "react";
import type { SharedValue } from "react-native-reanimated";

import { usePinStage } from "@/hooks/use-pin-stage";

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
const RANGE = { pinAt: 1000, joinAts: [1126] };

describe("usePinStage", () => {
  it("is off while its section isn't laid out", async () => {
    const { result } = await renderHook(() => usePinStage(scrolledTo(1200), null));
    expect(result.current).toBe(0);
  });

  it("holds the heading once the page reaches it", async () => {
    const { result } = await renderHook(() => usePinStage(scrolledTo(1000), RANGE));
    expect(result.current).toBe(1);
  });

  it("holds both lines once the second reaches the bar", async () => {
    const { result } = await renderHook(() => usePinStage(scrolledTo(1126), RANGE));
    expect(result.current).toBe(2);
  });
});
