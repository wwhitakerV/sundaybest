import { Keyboard, LayoutAnimation } from "react-native";
import { act, renderHook } from "@tests/helpers/render";

import { useKeyboardOverlap } from "@/hooks/use-keyboard-overlap";

/** The keyboard rising 300pt, over a quarter of a second. */
async function rise() {
  const listener = jest
    .mocked(Keyboard.addListener)
    .mock.calls.findLast(([event]) => event === "keyboardWillChangeFrame")?.[1];
  await act(() =>
    listener?.({
      duration: 250,
      easing: "keyboard",
      endCoordinates: { screenX: 0, screenY: 1034, width: 750, height: 300 },
    }),
  );
}

describe("useKeyboardOverlap", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.spyOn(Keyboard, "addListener");
    jest.spyOn(LayoutAnimation, "configureNext").mockImplementation(() => undefined);
  });

  it("says how far the keys cover the screen, its change on their curve", async () => {
    const { result } = await renderHook(() => useKeyboardOverlap());
    expect(result.current).toBe(0);

    await rise();

    expect(result.current).toBe(300);
    expect(LayoutAnimation.configureNext).toHaveBeenCalledTimes(1);
  });

  it("leaves the layout alone where what rides the keys moves by itself", async () => {
    const { result } = await renderHook(() => useKeyboardOverlap({ animated: false }));

    await rise();

    expect(result.current).toBe(300);
    expect(LayoutAnimation.configureNext).not.toHaveBeenCalled();
  });
});
