// RNTL's own renderHook: this hook needs no providers.
import { act, renderHook } from "@testing-library/react-native";
import { withDelay, withSequence, withTiming } from "react-native-reanimated";

import { useFinishIntro } from "@/features/plans/hooks/use-finish-intro";
import { FINALE_SPEED } from "@/features/plans/logic/finish-intro";
import { motion } from "@/theme";

// Each timing's end is held back until a test lets it finish, as the UI thread would.
let mockEnds: { duration: number; finish: () => void }[] = [];
jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual<object>("react-native-reanimated"),
  runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
  withDelay: jest.fn((_ms: number, value: unknown) => value),
  withSequence: jest.fn((...steps: unknown[]) => steps.at(-1)),
  withTiming: jest.fn(
    (to: number, config: { duration: number }, done?: (finished: boolean) => void) => {
      mockEnds.push({ duration: config.duration, finish: () => done?.(true) });
      return to;
    },
  ),
}));

const { riseMs, settleMs, spin, wordsAfterBurstMs } = motion.finishIntro;
const DAY = { holdMs: 800, bursts: false, plays: true };
const PLAN = { holdMs: 2600, bursts: true, plays: true };
const AT_REST = { holdMs: 2600, bursts: true, plays: false };
/** Plan complete rising straight into its place: it bursts there, and never settles after. */
const IN_PLACE = { ...PLAN, settles: false };
const finish = (duration: number) => mockEnds.find((end) => end.duration === duration)?.finish();

beforeEach(() => {
  mockEnds = [];
  jest.mocked(withDelay).mockClear();
  jest.mocked(withSequence).mockClear();
  jest.mocked(withTiming).mockClear();
});

describe("useFinishIntro", () => {
  it("keeps the planet alone, and the words waiting, until the planet is drawn", async () => {
    const { result } = await renderHook(() => useFinishIntro(false, PLAN));
    expect(result.current.arrival).toBe("waiting");
    expect(withTiming).not.toHaveBeenCalled();
  });

  it("rises the planet into the screen first", async () => {
    await renderHook(() => useFinishIntro(true, PLAN));
    expect(jest.mocked(withTiming).mock.calls[0]?.[1]).toMatchObject({ duration: riseMs });
  });

  it("holds the planet's change until it has risen", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, PLAN));
    expect(result.current.planet.risen).toBe(false);
    await act(() => finish(riseMs));
    expect(result.current.planet.risen).toBe(true);
  });

  it("lets the planet's change play out after it has risen, before it settles", async () => {
    await renderHook(() => useFinishIntro(true, PLAN));
    expect(withDelay).toHaveBeenCalledWith(riseMs + PLAN.holdMs, 1, expect.anything());
  });

  it("lets the words in once the planet has settled", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, PLAN));
    expect(result.current.arrival).toBe("waiting");
    await act(() => finish(settleMs));
    expect(result.current.arrival).toBe("arriving");
  });

  it("rises the planet straight into its place when it doesn't settle, so nothing moves after", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, IN_PLACE));
    expect(result.current.planet.inPlace).toBe(true);
    expect(result.current.planet.settle.get()).toBe(1);
    expect(withTiming).not.toHaveBeenCalledWith(1, expect.objectContaining({ duration: settleMs }));
  });

  it("keeps the words waiting while the planet bursts in its place", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, IN_PLACE));
    await act(() => finish(riseMs));
    await act(() => finish(spin.easeMs));
    expect(result.current.arrival).toBe("waiting");
  });

  it("lets the words in a beat after the burst has played, when it doesn't settle", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, IN_PLACE));
    await act(() => finish(riseMs));
    await act(() => finish(spin.easeMs));

    expect(withDelay).toHaveBeenCalledWith(
      motion.planObject.burstMs + wordsAfterBurstMs,
      expect.anything(),
    );
    await act(() => finish(0));
    expect(result.current.arrival).toBe("arriving");
  });

  it("leaves the day's markings unmade while the planet rises", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, DAY));
    expect(result.current.planet.finale.grow.get()).toBe(0);
  });

  it("makes the day's markings the moment the planet has risen, over the spin's time", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, DAY));
    await act(() => finish(riseMs));
    expect(withTiming).toHaveBeenCalledWith(1, expect.objectContaining({ duration: spin.growMs }));
    expect(result.current.planet.finale.grow.get()).toBe(1);
  });

  it("starts quickening just before the planet lands, so arriving and turning are one movement", async () => {
    await renderHook(() => useFinishIntro(true, DAY));
    expect(withDelay).toHaveBeenCalledWith(riseMs - spin.leadMs, FINALE_SPEED);
  });

  it("is at full speed as soon after landing as before", async () => {
    await renderHook(() => useFinishIntro(true, DAY));
    expect(withTiming).toHaveBeenCalledWith(
      FINALE_SPEED,
      expect.objectContaining({ duration: spin.leadMs + spin.quickenMs }),
    );
  });

  it("goes back to its own speed as it slides down", async () => {
    await renderHook(() => useFinishIntro(true, DAY));
    expect(withSequence).toHaveBeenCalledWith(FINALE_SPEED, 1);
    expect(withDelay).toHaveBeenCalledWith(DAY.holdMs - spin.quickenMs, 1);
    expect(withTiming).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ duration: spin.easeMs }),
      expect.any(Function),
    );
  });

  it("slows Plan complete's planet back to its own turn once its markings are made", async () => {
    await renderHook(() => useFinishIntro(true, PLAN));
    expect(withDelay).toHaveBeenCalledWith(spin.growMs - spin.quickenMs, 1);
  });

  it("holds Plan complete's burst until its planet has slowed", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, PLAN));
    expect(result.current.planet.finale.burst).toBe(false);
    await act(() => finish(spin.easeMs));
    expect(result.current.planet.finale.burst).toBe(true);
  });

  it("leaves Day complete's planet free to burst, having none to hold", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, DAY));
    expect(result.current.planet.finale.burst).toBe(true);
  });

  it("keeps a page seen before still waiting while it's coming up, its planet already open", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, { ...AT_REST, up: false }));
    expect(result.current.arrival).toBe("waiting");
    expect(result.current.planet.settle.get()).toBe(1);
  });

  it("keeps a page seen before waiting while its planet isn't drawn, though it's up", async () => {
    const { result } = await renderHook(() => useFinishIntro(false, { ...AT_REST, up: true }));
    expect(result.current.arrival).toBe("waiting");
  });

  it("lets a page seen before's words in, a frame after it's up with its planet drawn", async () => {
    const { result, rerender } = await renderHook(
      ({ up }: { up: boolean }) => useFinishIntro(true, { ...AT_REST, up }),
      { initialProps: { up: false } },
    );
    await rerender({ up: true });
    expect(result.current.arrival).toBe("waiting");

    await act(() => finish(0));
    expect(result.current.arrival).toBe("arriving");
  });

  it("shows the page simply there when the planet has nothing to play", async () => {
    const { result } = await renderHook(() => useFinishIntro(true, AT_REST));
    expect(withTiming).not.toHaveBeenCalled();
    expect(result.current.arrival).toBe("settled");
    expect(result.current.planet.rise.get()).toBe(1);
  });
});
