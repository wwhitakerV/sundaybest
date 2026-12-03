import { act, renderHook } from "@testing-library/react-native";
import type { LayoutChangeEvent } from "react-native";

import { usePinSections } from "@/hooks/use-pin-sections";
import { getPinLift } from "@/utils/layout/getPinLift";
import { getPinRange } from "@/utils/layout/getPinRange";

const layoutAt = (y: number, height = 0) =>
  ({ nativeEvent: { layout: { x: 0, y, width: 300, height } } }) as LayoutChangeEvent;

describe("usePinSections", () => {
  it("knows nothing of a section until it and its heading are laid out", async () => {
    const { result } = await renderHook(() => usePinSections());
    await act(() => {
      result.current.on.container(layoutAt(200));
      result.current.on.section("peace")(layoutAt(100, 400));
    });
    expect(result.current.anchorsFor("peace")).toBeNull();
  });

  it("places each heading down the page, pushed off by the next heading — the last by its section's end", async () => {
    const { result } = await renderHook(() => usePinSections());
    await act(() => {
      result.current.on.container(layoutAt(200));
      result.current.on.section("peace")(layoutAt(0, 400));
      result.current.on.head("peace")(layoutAt(13, 32));
      result.current.on.section("hope")(layoutAt(424, 300));
      result.current.on.head("hope")(layoutAt(13, 32));
    });
    expect(result.current.anchorsFor("peace")).toEqual({
      headY: 213,
      headHeight: 32,
      joins: [],
      endY: 637,
    });
    expect(result.current.anchorsFor("hope")).toEqual({
      headY: 637,
      headHeight: 32,
      joins: [],
      endY: 924,
    });
  });

  it("takes the next heading by where it sits, not the order it was laid out in", async () => {
    const { result } = await renderHook(() => usePinSections());
    await act(() => {
      result.current.on.container(layoutAt(0));
      result.current.on.section("hope")(layoutAt(500, 300));
      result.current.on.head("hope")(layoutAt(0, 32));
      result.current.on.section("peace")(layoutAt(0, 476));
      result.current.on.head("peace")(layoutAt(0, 32));
    });
    expect(result.current.anchorsFor("peace")?.endY).toBe(500);
    expect(result.current.anchorsFor("hope")?.endY).toBe(800);
  });

  it("leaves no moment with nothing held: the next is held as the last is pushed out of view", async () => {
    const { result } = await renderHook(() => usePinSections());
    await act(() => {
      result.current.on.container(layoutAt(0));
      result.current.on.section("peace")(layoutAt(0, 476));
      result.current.on.head("peace")(layoutAt(0, 32));
      result.current.on.section("hope")(layoutAt(500, 300));
      result.current.on.head("hope")(layoutAt(0, 32));
    });
    const bar = { clearTop: 100, gap: 8, pad: 12 };
    const peace = getPinRange({ ...result.current.anchorsFor("peace")!, ...bar });
    const hope = getPinRange({ ...result.current.anchorsFor("hope")!, ...bar });
    // The bar's foot sits 32 + 12 under its top line: pushed that far, it's under the header.
    expect(getPinLift(hope.pinAt, peace.releaseAt)).toBe(32 + 12);
    expect(getPinLift(hope.pinAt - 22, peace.releaseAt)).toBe(22);
  });
});
