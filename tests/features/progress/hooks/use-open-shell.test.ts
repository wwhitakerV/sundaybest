// RNTL's own renderHook: this hook needs no providers, and the helper's Expo Router testing
// library would put its own Reanimated mock over this one.
import type { SkImage, SkShader } from "@shopify/react-native-skia";
import { renderHook, waitFor } from "@testing-library/react-native";
import type * as ReactModule from "react";
import type { SharedValue } from "react-native-reanimated";

import CRACK_PLATES from "@/features/progress/data/crack-plates.json";
import type { PlanetLook } from "@/features/progress/components/draw-planet";
import { makePieceSprites } from "@/features/progress/components/make-piece-sprites";
import { type OpenShell, useOpenShell } from "@/features/progress/hooks/use-open-shell";
import { motion } from "@/theme";
import { buildPlanetLook } from "@tests/factories/planet-look";

// The reaction runs as the UI thread would: after each render, with what it read and read before.
jest.mock("react-native-reanimated", () => {
  const { useEffect, useRef } = jest.requireActual<typeof ReactModule>("react");
  return {
    ...jest.requireActual<object>("react-native-reanimated"),
    runOnJS: (fn: (...args: unknown[]) => unknown) => fn,
    useAnimatedReaction: <T>(read: () => T, react: (now: T, before: T | null) => void) => {
      const now = read();
      const before = useRef<T | null>(null);
      useEffect(() => {
        react(now, before.current);
        before.current = now;
      });
    },
  };
});
jest.mock("@/features/progress/components/make-piece-sprites", () => ({
  makePieceSprites: jest.fn(),
}));

const make = jest.mocked(makePieceSprites);
const dispose = jest.fn();
/** A Skia object stand-in: a host object, never a plain one. */
class Host {}

function spritesFor() {
  return [
    {
      image: { dispose } as unknown as SkImage,
      index: 0,
      left: 0,
      top: 0,
      width: 1,
      height: 1,
      z: 0,
    },
  ];
}

function clock(ms: number): SharedValue<number> {
  return { get: () => ms } as unknown as SharedValue<number>;
}

function planLook(around: number, relief: SkShader = new Host() as SkShader): PlanetLook {
  return buildPlanetLook({
    plates: CRACK_PLATES,
    crackAround: around,
    map: new Host() as SkShader,
    reliefTo: relief,
    openedFrom: 0,
    openedTo: 1,
  });
}

/**
 * `openedFrom` 0 while it breaks on screen; left out for a plan already open when shown.
 * `burst`: how far its burst has gone, begun unless said.
 */
type Props = { look: PlanetLook; opened: number; ms: number; openedFrom?: number; burst?: number };
/** Every render's result, in turn: what each frame drew from, before the reaction caught up. */
const renders: OpenShell[] = [];
const render = (initialProps: Props) =>
  renderHook(
    ({ look, opened, ms, openedFrom, burst = 1 }: Props) => {
      const shell = useOpenShell({
        opened,
        openedFrom,
        elapsed: clock(ms),
        burst: clock(burst),
        look,
        size: 300,
        small: false,
      });
      renders.push(shell);
      return shell;
    },
    { initialProps },
  );

beforeEach(() => {
  make.mockReset();
  make.mockImplementation(spritesFor);
  dispose.mockClear();
  renders.length = 0;
});

describe("useOpenShell", () => {
  it("makes no images in its first render, so its page arrives without waiting on them", async () => {
    await render({ look: planLook(0.1), opened: 1, ms: 4000, openedFrom: 0 });
    expect(renders[0]?.sprites).toBeNull();
  });

  it("makes its pieces' images a frame after it's first drawn", async () => {
    const { result } = await render({ look: planLook(0.1), opened: 1, ms: 4000, openedFrom: 0 });
    await waitFor(() => expect(result.current.sprites).not.toBeNull());
    expect(make).toHaveBeenCalledTimes(1);
  });

  it("starts the hover from when its pieces come to rest", async () => {
    const { result } = await render({ look: planLook(0.1), opened: 1, ms: 4000, openedFrom: 0 });
    expect(result.current.restsAt).toBe(4000 + motion.planObject.burstMs);
  });

  it("reads where it broke as its burst begins, however long after it was shown", async () => {
    const BREAKING = { look: planLook(0.1), opened: 1, openedFrom: 0 };
    const { result, rerender } = await render({ ...BREAKING, ms: 1000, burst: 0 });
    expect(result.current.restsAt).toBeNull();
    expect(result.current.brokeAt).toBeNull();

    await rerender({ ...BREAKING, ms: 9000, burst: 0.01 });

    expect(result.current.restsAt).toBe(9000 + motion.planObject.burstMs);
  });

  it("makes no images while it holds", async () => {
    const { result } = await render({ look: planLook(0.1), opened: 0, ms: 0 });
    expect(make).not.toHaveBeenCalled();
    expect(result.current.sprites).toBeNull();
  });

  it("breaks again where it broke before, when a plan is shown again", async () => {
    const first = planLook(0.1);
    const { result, rerender } = await render({ look: first, opened: 1, ms: 4000, openedFrom: 0 });
    const pose = result.current.brokeAt;
    await rerender({ look: planLook(0.6), opened: 1, ms: 20000 });
    await rerender({ look: { ...first }, opened: 1, ms: 50000 });
    expect(result.current.brokeAt).toBe(pose);
  });

  it("keeps a plan's images while others are shown, never making them twice", async () => {
    const first = planLook(0.1);
    const { result, rerender } = await render({ look: first, opened: 1, ms: 4000 });
    await waitFor(() => expect(make).toHaveBeenCalledTimes(1));
    await rerender({ look: planLook(0.6), opened: 1, ms: 20000 });
    await waitFor(() => expect(make).toHaveBeenCalledTimes(2));
    await rerender({ look: { ...first }, opened: 1, ms: 50000 });
    await waitFor(() => expect(result.current.sprites).not.toBeNull());
    expect(make).toHaveBeenCalledTimes(2);
    expect(dispose).not.toHaveBeenCalled();
  });

  it("makes new images when the planet itself changes", async () => {
    const { rerender } = await render({ look: planLook(0.1), opened: 1, ms: 4000 });
    await waitFor(() => expect(make).toHaveBeenCalledTimes(1));
    await rerender({ look: planLook(0.1), opened: 1, ms: 4000 });
    await waitFor(() => expect(make).toHaveBeenCalledTimes(2));
  });

  it("holds only a few plans' images, so paging through plans can't pile them up", async () => {
    jest.useFakeTimers({ advanceTimers: true });
    const { rerender } = await render({ look: planLook(0), opened: 1, ms: 0 });
    for (let k = 1; k < 8; k += 1) {
      await waitFor(() => expect(make).toHaveBeenCalledTimes(k));
      await rerender({ look: planLook(k / 10), opened: 1, ms: k * 1000 });
    }
    jest.runAllTimers();
    expect(dispose.mock.calls.length).toBeGreaterThanOrEqual(5);
  });

  // As the gallery's last stage sends it: every plan "just broken", though only the first broke.
  const BROKEN = { opened: 1, openedFrom: 0 };

  it("has an open plan's pieces aside from its first frame, when it's switched to", async () => {
    const { rerender } = await render({ look: planLook(0.1), ms: 4000, ...BROKEN });
    const first = renders.length;
    await rerender({ look: planLook(0.6), ms: 20000, ...BROKEN });
    expect(renders.at(first)?.pushes.some((push) => push > 0)).toBe(true);
  });

  it("has a kept plan's resting images from its first frame, when it's switched back to", async () => {
    const back = planLook(0.1);
    const { rerender } = await render({ look: back, ms: 4000, ...BROKEN });
    await waitFor(() => expect(make).toHaveBeenCalledTimes(1));
    await rerender({ look: planLook(0.6), ms: 20000, ...BROKEN });
    await waitFor(() => expect(make).toHaveBeenCalledTimes(2));
    const first = renders.length;
    await rerender({ look: back, ms: 30000, ...BROKEN });
    expect(renders.at(first)?.sprites).not.toBeNull();
  });

  it("makes a newly switched-to plan's images a frame on, not as it's switched to", async () => {
    const { rerender } = await render({ look: planLook(0.1), ms: 4000, ...BROKEN });
    await waitFor(() => expect(make).toHaveBeenCalledTimes(1));
    const first = renders.length;
    await rerender({ look: planLook(0.6), ms: 20000, ...BROKEN });
    expect(renders.at(first)?.sprites).toBeNull();
  });

  it("keeps a switched-to plan where it first showed it, once the clock's been read", async () => {
    const { result, rerender } = await render({ look: planLook(0.1), ms: 4000, ...BROKEN });
    const first = renders.length;
    await rerender({ look: planLook(0.6), ms: 20000, ...BROKEN });
    expect(result.current.brokeAt).toBe(renders.at(first)?.brokeAt);
  });

  it("rests an open plan it never saw break at one angle, whenever it's shown", async () => {
    const { result: early } = await render({ look: planLook(0.6), opened: 1, ms: 1000 });
    const { result: late } = await render({ look: planLook(0.6), opened: 1, ms: 90000 });
    expect(late.current.brokeAt).toBe(early.current.brokeAt);
  });
});
