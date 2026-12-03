// RNTL's own renderHook: this hook needs no providers.
import type { SkImage } from "@shopify/react-native-skia";
import { act, renderHook } from "@testing-library/react-native";

import {
  ART_LOAD_LIMIT_MS,
  createArtStore,
  useArt,
} from "@/features/progress/hooks/use-shared-art";

const IMAGE = { width: () => 1 } as unknown as SkImage;

/** A load that's held until the test says how it ends. */
function aHeldLoad() {
  let settle: (image: SkImage | null) => void = () => undefined;
  let fail: (error: Error) => void = () => undefined;
  const load = jest.fn(
    () =>
      new Promise<SkImage | null>((resolve, reject) => {
        settle = resolve;
        fail = reject;
      }),
  );
  return {
    load,
    arrive: (image: SkImage | null) =>
      act(async () => {
        settle(image);
        await Promise.resolve();
      }),
    fail: (error: Error) =>
      act(async () => {
        fail(error);
        await Promise.resolve();
      }),
  };
}

describe("useArt", () => {
  it("asks for nothing while it isn't wanted", async () => {
    const held = aHeldLoad();
    const store = createArtStore(held.load, jest.fn());
    const { result } = await renderHook(() => useArt(store, false));

    expect(held.load).not.toHaveBeenCalled();
    expect(result.current).toEqual({ image: null, failed: false });
  });

  it("gives a planet made before the art arrives the art, once it does", async () => {
    const held = aHeldLoad();
    const store = createArtStore(held.load, jest.fn());
    const { result } = await renderHook(() => useArt(store, true));
    expect(result.current.image).toBeNull();

    await held.arrive(IMAGE);

    expect(result.current.image).toBe(IMAGE);
  });

  it("loads it once for every planet, and a later one has it from its first frame", async () => {
    const held = aHeldLoad();
    const store = createArtStore(held.load, jest.fn());
    await renderHook(() => useArt(store, true));
    await renderHook(() => useArt(store, true));
    await held.arrive(IMAGE);

    const { result: later } = await renderHook(() => useArt(store, true));

    expect(later.current.image).toBe(IMAGE);
    expect(held.load).toHaveBeenCalledTimes(1);
  });

  it("says the art failed, and why, when it can't be loaded", async () => {
    const held = aHeldLoad();
    const said = jest.fn();
    const store = createArtStore(held.load, said);
    const { result } = await renderHook(() => useArt(store, true));

    await held.fail(new Error("no file"));

    expect(result.current).toEqual({ image: null, failed: true });
    expect(said).toHaveBeenCalledWith("no file");
  });

  it("says the art failed when it loads as nothing", async () => {
    const held = aHeldLoad();
    const said = jest.fn();
    const store = createArtStore(held.load, said);
    const { result } = await renderHook(() => useArt(store, true));

    await held.arrive(null);

    expect(result.current.failed).toBe(true);
    expect(said).toHaveBeenCalledTimes(1);
  });

  it("says the art failed if it hasn't come in a while, and takes it still if it comes late", async () => {
    jest.useFakeTimers();
    const held = aHeldLoad();
    const said = jest.fn();
    const store = createArtStore(held.load, said);
    const { result } = await renderHook(() => useArt(store, true));

    await act(() => jest.advanceTimersByTime(ART_LOAD_LIMIT_MS));
    expect(result.current).toEqual({ image: null, failed: true });
    expect(said).toHaveBeenCalledTimes(1);

    await held.arrive(IMAGE);
    expect(result.current).toEqual({ image: IMAGE, failed: false });
    jest.useRealTimers();
  });

  it("never loads again once it's failed, so it's said once", async () => {
    const held = aHeldLoad();
    const said = jest.fn();
    const store = createArtStore(held.load, said);
    await renderHook(() => useArt(store, true));
    await held.fail(new Error("no file"));

    await renderHook(() => useArt(store, true));

    expect(held.load).toHaveBeenCalledTimes(1);
    expect(said).toHaveBeenCalledTimes(1);
  });
});
