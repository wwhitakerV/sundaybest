// RNTL's own renderHook: this hook needs no providers, and the helper's Expo Router testing
// library would put its own Reanimated mock over this one.
import { act, renderHook } from "@testing-library/react-native";
import { withTiming } from "react-native-reanimated";

import { useOpenEntrance } from "@/features/progress/hooks/use-open-entrance";
import { motion } from "@/theme";

jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual<object>("react-native-reanimated"),
  withTiming: jest.fn((to: number) => to),
}));

const timing = jest.mocked(withTiming);
type Input = {
  open: boolean;
  ready: boolean;
  known: boolean;
  onLate?: () => void;
  waitFor?: string;
  held?: boolean;
};

beforeEach(() => timing.mockClear());
afterEach(() => jest.useRealTimers());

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

  it("is simply there once it's ready, never fading in", async () => {
    const { result, rerender } = await renderHook((input: Input) => useOpenEntrance(input), {
      initialProps: { open: true, ready: false, known: true },
    });
    await rerender({ open: true, ready: true, known: true });
    expect(result.current.get()).toBe(1);
    expect(timing).not.toHaveBeenCalled();
  });

  it("is hidden again while another open plan is made ready", async () => {
    const { result, rerender } = await renderHook((input: Input) => useOpenEntrance(input), {
      initialProps: { open: true, ready: true, known: true },
    });
    await rerender({ open: true, ready: false, known: true });
    expect(result.current.get()).toBe(0);
    await rerender({ open: true, ready: true, known: true });
    expect(result.current.get()).toBe(1);
  });

  it("comes in anyway, after a short wait, if something it waits for never arrives", async () => {
    jest.useFakeTimers();
    const late = jest.fn();
    const { result } = await renderHook(() =>
      useOpenEntrance({ open: true, ready: false, known: true, onLate: late }),
    );
    await act(() => jest.advanceTimersByTime(motion.planObject.enterWaitMs));
    expect(result.current.get()).toBe(1);
    expect(late).toHaveBeenCalledTimes(1);
  });

  it("never comes in without what it's held for (its cross), however long that takes", async () => {
    jest.useFakeTimers();
    const { result } = await renderHook(() =>
      useOpenEntrance({ open: true, ready: true, known: true, held: true }),
    );
    await act(() => jest.advanceTimersByTime(motion.planObject.enterWaitMs * 4));
    expect(result.current.get()).toBe(0);
  });

  it("says nothing's late while it's held, for it hasn't come in", async () => {
    jest.useFakeTimers();
    const late = jest.fn();
    const { result } = await renderHook(() =>
      useOpenEntrance({ open: true, ready: false, known: true, held: true, onLate: late }),
    );
    await act(() => jest.advanceTimersByTime(motion.planObject.enterWaitMs));
    expect(result.current.get()).toBe(0);
    expect(late).not.toHaveBeenCalled();
  });

  it("is simply there once what held it arrives", async () => {
    const { result, rerender } = await renderHook((input: Input) => useOpenEntrance(input), {
      initialProps: { open: true, ready: true, known: true, held: true },
    });
    await rerender({ open: true, ready: true, known: true, held: false });
    expect(result.current.get()).toBe(1);
  });

  it("says nothing's late when all of it is ready in time", async () => {
    jest.useFakeTimers();
    const late = jest.fn();
    const { rerender } = await renderHook((input: Input) => useOpenEntrance(input), {
      initialProps: { open: true, ready: false, known: true, onLate: late },
    });
    await rerender({ open: true, ready: true, known: true, onLate: late });
    await act(() => jest.advanceTimersByTime(motion.planObject.enterWaitMs));
    expect(late).not.toHaveBeenCalled();
  });

  it("waits again for another plan, though the last never got ready either", async () => {
    jest.useFakeTimers();
    const { result, rerender } = await renderHook((input: Input) => useOpenEntrance(input), {
      initialProps: { open: true, ready: false, known: true, waitFor: "plan-a" },
    });
    await act(() => jest.advanceTimersByTime(motion.planObject.enterWaitMs));
    await rerender({ open: true, ready: false, known: true, waitFor: "plan-b" });
    expect(result.current.get()).toBe(0);
    await act(() => jest.advanceTimersByTime(motion.planObject.enterWaitMs));
    expect(result.current.get()).toBe(1);
  });

  it("waits again once it's been made ready and another has to be", async () => {
    jest.useFakeTimers();
    const { result, rerender } = await renderHook((input: Input) => useOpenEntrance(input), {
      initialProps: { open: true, ready: false, known: true },
    });
    await act(() => jest.advanceTimersByTime(motion.planObject.enterWaitMs));
    await rerender({ open: true, ready: true, known: true });
    await rerender({ open: true, ready: false, known: true });
    expect(result.current.get()).toBe(0);
  });
});
