// RNTL's own renderHook: this hook needs no providers.
import { renderHook } from "@testing-library/react-native";
import type { SharedValue } from "react-native-reanimated";

import { usePlanetClock } from "@/features/progress/hooks/use-planet-clock";

// One frame, run by hand: the UI thread's frame callback, as a test calls it.
let mockFrame: ((frame: { timeSincePreviousFrame: number | null }) => void) | null = null;
jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual<object>("react-native-reanimated"),
  useFrameCallback: (callback: NonNullable<typeof mockFrame>) => {
    mockFrame = callback;
    return { setActive: jest.fn(), isActive: false, callbackId: 0 };
  },
}));

const at = (speed: number) =>
  ({ value: speed, get: () => speed }) as unknown as SharedValue<number>;

describe("usePlanetClock", () => {
  it("runs at its own speed when it's given none", async () => {
    const { result } = await renderHook(() => usePlanetClock(true));
    mockFrame?.({ timeSincePreviousFrame: 16 });
    expect(result.current.get()).toBe(16);
  });

  it("runs as many times faster as it's told", async () => {
    const { result } = await renderHook(() => usePlanetClock(true, at(150)));
    mockFrame?.({ timeSincePreviousFrame: 16 });
    expect(result.current.get()).toBe(16 * 150);
  });
});
