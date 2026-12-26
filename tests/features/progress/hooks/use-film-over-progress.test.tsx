import { act, renderHook } from "@tests/helpers/render";
import type * as ExpoRouter from "expo-router";

import { planSculpture } from "@/entities/sculpture";
import { useFilmOverProgress } from "@/features/progress/hooks/use-film-over-progress";
import { SPIN_MS } from "@/features/progress/logic/tap-spin";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";

let mockStill = false;
jest.mock("@/core/accessibility/use-reduce-motion", () => ({
  useReduceMotion: () => mockStill,
  useReduceMotionSetting: () => mockStill,
}));
jest.mock("@/ui/organisms/tab-bar/tab-bar-accessory", () => ({
  ...jest.requireActual<object>("@/ui/organisms/tab-bar/tab-bar-accessory"),
  useHideTabBar: jest.fn(),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useIsFocused: () => true,
}));

const { now: _now, ...LOOK } = planSculpture({
  planId: "plan-1",
  createdAt: "2026-11-01T00:00:00.000Z",
  lengthDays: 1,
  days: [],
  completed: false,
});
const WHOLE = { ...LOOK, opened: 0, plays: false, growKey: 0, waiting: false };

afterEach(() => {
  mockStill = false;
});

describe("useFilmOverProgress", () => {
  it("starts each film from its beginning, however far the last one got", async () => {
    const { result } = await renderHook(() => useFilmOverProgress("plan-1", WHOLE));
    // The test's Reanimated makes its values afresh each render: read the ones the tap wrote.
    const { stage, explore } = result.current;
    stage.time.set(9000);
    stage.leaving.set(1);

    await act(() => explore());

    expect(stage.time.get()).toBe(0);
    expect(stage.leaving.get()).toBe(0);
  });

  it("opens a new film after the last one has closed", async () => {
    const { result } = await renderHook(() => useFilmOverProgress("plan-1", WHOLE));
    await act(() => result.current.explore());
    const first = result.current.film?.session;

    await act(() => result.current.closeFilm());
    await act(() => result.current.explore());

    expect(result.current.film?.session).not.toBe(first);
  });

  it("opens once, however quickly it's asked twice in the same moment", async () => {
    const { result } = await renderHook(() => useFilmOverProgress("plan-1", WHOLE));

    await act(() => {
      result.current.explore();
      result.current.explore();
    });

    expect(result.current.film?.session).toBe(1);
  });

  it("asks the tab bar away the moment it's tapped, as the flood starts", async () => {
    const { result } = await renderHook(() => useFilmOverProgress("plan-1", WHOLE));
    await act(() => result.current.explore());
    expect(useHideTabBar).toHaveBeenLastCalledWith(true);
  });

  it("starts the tap's own clock for a planet broken open too: its flood runs on it", async () => {
    const { result } = await renderHook(() =>
      useFilmOverProgress("plan-1", { ...WHOLE, opened: 1 }),
    );
    const { stage, explore } = result.current;
    stage.sinceTap.set(-1);
    stage.spins.set(true);
    await act(() => explore());
    expect(stage.sinceTap.get()).toBe(SPIN_MS);
    expect(stage.spins.get()).toBe(false);
  });

  it("tells the planet to spin when it's whole", async () => {
    const { result } = await renderHook(() => useFilmOverProgress("plan-1", WHOLE));
    const { stage, explore } = result.current;
    await act(() => explore());
    expect(stage.spins.get()).toBe(true);
  });

  it("spins a whole planet the moment it's tapped", async () => {
    const { result } = await renderHook(() => useFilmOverProgress("plan-1", WHOLE));
    await act(() => result.current.explore());
    expect(result.current.film?.spins).toBe(true);
  });

  it("never spins one broken open", async () => {
    const { result } = await renderHook(() =>
      useFilmOverProgress("plan-1", { ...WHOLE, opened: 1 }),
    );
    await act(() => result.current.explore());
    expect(result.current.film?.spins).toBe(false);
  });

  it("never spins under Reduce Motion", async () => {
    mockStill = true;
    const { result } = await renderHook(() => useFilmOverProgress("plan-1", WHOLE));
    await act(() => result.current.explore());
    expect(result.current.film?.spins).toBe(false);
  });

  it("opens nothing until the plan shown has its own planet", async () => {
    const { result } = await renderHook(() => useFilmOverProgress("plan-1", null));
    await act(() => result.current.explore());
    expect(result.current.film).toBeNull();
  });
});
