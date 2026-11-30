// RNTL's own renderHook: this hook needs no providers, and the helper's Expo Router testing
// library would put its own Reanimated mock over this one.
import { renderHook } from "@testing-library/react-native";
import { Easing, withDelay, withTiming } from "react-native-reanimated";
import { useBurst } from "@/features/progress/hooks/use-burst";
import { BURST } from "@/features/progress/logic/burst-shape";
import { motion } from "@/theme";

jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual<object>("react-native-reanimated"),
  withTiming: jest.fn((to: number) => to),
  withDelay: jest.fn((_ms: number, value: number) => value),
}));

const timing = jest.mocked(withTiming);
const delay = jest.mocked(withDelay);
// The burst runs at an even pace (linear); the cross's rise eases. Told apart by that, as the
// two can take as long as each other.
const rises = () =>
  timing.mock.calls.filter(
    ([, config]) =>
      config?.duration === motion.planObject.crossRiseMs && config.easing !== Easing.linear,
  );
/** The burst's own timings: the cross's entrance takes others. */
const bursts = () =>
  timing.mock.calls.filter(
    ([, config]) =>
      config?.duration === motion.planObject.burstMs && config.easing === Easing.linear,
  );

beforeEach(() => {
  timing.mockClear();
  delay.mockClear();
});

describe("useBurst", () => {
  it("is over when the shell isn't breaking open", async () => {
    const { result } = await renderHook(() =>
      useBurst({ opened: 1, openedFrom: 1, still: false, replay: 0 }),
    );
    expect(result.current.progress.get()).toBe(1);
    expect(timing).not.toHaveBeenCalled();
  });

  it("plays once over the burst's time when the shell breaks open", async () => {
    await renderHook(() => useBurst({ opened: 1, openedFrom: 0, still: false, replay: 0 }));
    expect(bursts()).toHaveLength(1);
    expect(bursts()[0]?.[0]).toBe(1);
  });

  it("never plays under Reduce Motion: it's simply open", async () => {
    const { result } = await renderHook(() =>
      useBurst({ opened: 1, openedFrom: 0, still: true, replay: 0 }),
    );
    expect(result.current.progress.get()).toBe(1);
    expect(timing).not.toHaveBeenCalled();
  });

  it("plays again when replayed", async () => {
    const { rerender } = await renderHook(
      ({ replay }: { replay: number }) =>
        useBurst({ opened: 1, openedFrom: 0, still: false, replay }),
      { initialProps: { replay: 0 } },
    );
    await rerender({ replay: 1 });
    expect(bursts()).toHaveLength(2);
  });

  it("waits, still whole, until the phone has said whether motion is reduced", async () => {
    const { result } = await renderHook(() =>
      useBurst({ opened: 1, openedFrom: 0, still: null, replay: 0 }),
    );
    expect(result.current.progress.get()).toBe(0);
    expect(timing).not.toHaveBeenCalled();
  });

  it("plays once the phone says motion isn't reduced", async () => {
    const { rerender } = await renderHook(
      ({ still }: { still: boolean | null }) =>
        useBurst({ opened: 1, openedFrom: 0, still, replay: 0 }),
      { initialProps: { still: null as boolean | null } },
    );
    await rerender({ still: false });
    expect(bursts()).toHaveLength(1);
  });
});

describe("useBurst, the cross", () => {
  const afterBreak = BURST.strain * motion.planObject.burstMs + motion.planObject.crossAfterBreakMs;

  it("stands risen and whole when the shell isn't breaking open", async () => {
    const { result } = await renderHook(() =>
      useBurst({ opened: 1, openedFrom: 1, still: false, replay: 0 }),
    );
    expect([result.current.crossRise.get(), result.current.crossFade.get()]).toEqual([1, 1]);
  });

  it("stands risen and whole under Reduce Motion", async () => {
    const { result } = await renderHook(() =>
      useBurst({ opened: 1, openedFrom: 0, still: true, replay: 0 }),
    );
    expect([result.current.crossRise.get(), result.current.crossFade.get()]).toEqual([1, 1]);
  });

  it("waits unseen until the phone has said whether motion is reduced", async () => {
    const { result } = await renderHook(() =>
      useBurst({ opened: 1, openedFrom: 0, still: null, replay: 0 }),
    );
    expect(result.current.crossFade.get()).toBe(0);
  });

  it("starts the moment after the shell breaks", async () => {
    await renderHook(() => useBurst({ opened: 1, openedFrom: 0, still: false, replay: 0 }));
    expect(delay.mock.calls.map(([ms]) => ms)).toEqual([afterBreak, afterBreak]);
  });

  it("fades in quickly, on its own clock", async () => {
    await renderHook(() => useBurst({ opened: 1, openedFrom: 0, still: false, replay: 0 }));
    const fades = timing.mock.calls.filter(
      ([to, config]) => to === 1 && config?.duration === motion.planObject.crossFadeMs,
    );
    expect(fades).toHaveLength(1);
  });

  it("rises slowly to where it rests", async () => {
    await renderHook(() => useBurst({ opened: 1, openedFrom: 0, still: false, replay: 0 }));
    expect(rises()).toHaveLength(1);
    expect(rises()[0]?.[0]).toBe(1);
  });

  it("carries a little past where it rests, then drifts back, in one motion", async () => {
    await renderHook(() => useBurst({ opened: 1, openedFrom: 0, still: false, replay: 0 }));
    const easing = rises()[0]?.[1]?.easing as ((t: number) => number) | undefined;
    const peak = Math.max(...[0.5, 0.6, 0.7, 0.8].map((t) => easing?.(t) ?? 0));
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThan(1.1);
  });
});
