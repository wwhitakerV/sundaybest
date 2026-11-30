// RNTL's own renderHook: this hook needs no providers, and the helper's Expo Router testing
// library would put its own Reanimated mock over this one.
import { renderHook } from "@testing-library/react-native";
import { withTiming } from "react-native-reanimated";

import { useOpenEntrance } from "@/features/progress/hooks/use-open-entrance";
import { motion } from "@/theme";

jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual<object>("react-native-reanimated"),
  withTiming: jest.fn((to: number) => to),
}));

const timing = jest.mocked(withTiming);
type Input = { open: boolean; ready: boolean; known: boolean };

beforeEach(() => timing.mockClear());

describe("useOpenEntrance", () => {
  it("leaves a planet that isn't already open as it is", async () => {
    const { result } = await renderHook(() =>
      useOpenEntrance({ open: false, ready: false, known: true }),
    );
    expect(result.current.get()).toBe(1);
  });

  it("shows nothing of an open planet until all of it is ready", async () => {
    const { result } = await renderHook(() =>
      useOpenEntrance({ open: true, ready: false, known: true }),
    );
    expect(result.current.get()).toBe(0);
  });

  it("waits until it's known whether motion is reduced", async () => {
    const { result } = await renderHook(() =>
      useOpenEntrance({ open: true, ready: true, known: false }),
    );
    expect(result.current.get()).toBe(0);
  });

  it("comes in over its entrance once it's ready", async () => {
    const { rerender } = await renderHook((input: Input) => useOpenEntrance(input), {
      initialProps: { open: true, ready: false, known: true },
    });
    await rerender({ open: true, ready: true, known: true });
    expect(timing).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ duration: motion.planObject.enterMs }),
    );
  });

  it("comes in again when another open plan is shown and has to be made ready", async () => {
    const { rerender } = await renderHook((input: Input) => useOpenEntrance(input), {
      initialProps: { open: true, ready: true, known: true },
    });
    await rerender({ open: true, ready: false, known: true });
    await rerender({ open: true, ready: true, known: true });
    expect(timing).toHaveBeenCalledTimes(2);
  });
});
