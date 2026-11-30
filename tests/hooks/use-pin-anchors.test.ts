import { act, renderHook } from "@testing-library/react-native";
import type { LayoutChangeEvent } from "react-native";

import { usePinAnchors } from "@/hooks/use-pin-anchors";

const layoutAt = (y: number, height = 0) =>
  ({ nativeEvent: { layout: { x: 0, y, width: 300, height } } }) as LayoutChangeEvent;

describe("usePinAnchors", () => {
  it("knows nothing until every part is laid out", async () => {
    const { result } = await renderHook(() => usePinAnchors(2));
    await act(() => {
      result.current.on.container(layoutAt(900));
      result.current.on.section(layoutAt(400, 1100));
      result.current.on.head(layoutAt(13, 16));
      result.current.on.body(layoutAt(41));
      result.current.on.joins[0]?.(layoutAt(0, 22));
    });
    expect(result.current.anchors).toBeNull();
  });

  it("places each part down the page, every line to join from where it sits in the body", async () => {
    const { result } = await renderHook(() => usePinAnchors(2));
    await act(() => {
      result.current.on.container(layoutAt(900));
      result.current.on.section(layoutAt(400, 1100));
      result.current.on.head(layoutAt(13, 16));
      result.current.on.body(layoutAt(41));
      result.current.on.joins[0]?.(layoutAt(0, 22));
      result.current.on.joins[1]?.(layoutAt(38, 16));
    });
    expect(result.current.anchors).toEqual({
      headY: 1313,
      headHeight: 16,
      joins: [
        { y: 1341, height: 22 },
        { y: 1379, height: 16 },
      ],
      endY: 2400,
    });
  });
});
