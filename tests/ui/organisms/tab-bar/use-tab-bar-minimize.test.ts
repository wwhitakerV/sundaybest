import type { SharedValue } from "react-native-reanimated";
import { renderHook } from "@tests/helpers/render";

import { buttonSpring, useTabBarMinimize } from "@/ui/organisms/tab-bar/use-tab-bar-minimize";

describe("the tab bar button's spring", () => {
  it("bounces into place as the button comes in", () => {
    expect(buttonSpring(true).overshootClamping).toBeFalsy();
  });

  it("never swings past hidden as it leaves, so it can't flash back into view", () => {
    expect(buttonSpring(false).overshootClamping).toBe(true);
  });
});

describe("the capsule and the floating button's room", () => {
  const ROOM = 76;

  async function capsule(taken: number) {
    const { result } = await renderHook(() =>
      useTabBarMinimize(false, false, 300, 54, {
        room: ROOM,
        taken: { value: taken } as SharedValue<number>,
      }),
    );
    return result.current.capsuleStyle;
  }

  it("leaves the floating button its room while it's there", async () => {
    expect(await capsule(0)).toMatchObject({ width: 300, marginRight: ROOM });
  });

  it("takes the button's room once it's gone: the tabs run the bar's full width", async () => {
    expect(await capsule(1)).toMatchObject({ width: 300 + ROOM, marginRight: 0 });
  });

  // The button's spring overshoots as it comes and goes; followed, the capsule
  // bounced a second time on top of its own bounce opening.
  it("never follows the button's spring past its room: only the capsule's own spring bounces", async () => {
    expect(await capsule(-0.1)).toMatchObject({ width: 300, marginRight: ROOM });
    expect(await capsule(1.1)).toMatchObject({ width: 300 + ROOM, marginRight: 0 });
  });
});
