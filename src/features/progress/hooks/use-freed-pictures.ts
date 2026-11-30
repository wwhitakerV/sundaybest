import type { SkPicture } from "@shopify/react-native-skia";
import { useEffect } from "react";
import {
  runOnUI,
  useAnimatedReaction,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";

import { retireLater } from "./retire-later";

/**
 * Frees each frame's recorded picture once two newer ones have replaced it —
 * the screen has drawn on by then — on the UI thread, where they're made. Left
 * to the garbage collector, which can't see how much they hold, they pile up:
 * and each holds on to every image it drew, so a plan's images let go of
 * would never really go. Once the planet's gone, its last two follow, as soon
 * as the screen can no longer be drawing them (`retireLater`).
 */
export function useFreedPictures(picture: SharedValue<SkPicture>): void {
  const before = useSharedValue<SkPicture | null>(null);
  useAnimatedReaction(
    () => picture.get(),
    (now, last) => {
      if (now === last) return;
      const older = before.get();
      before.set(last);
      older?.dispose();
    },
  );
  useEffect(
    () => () =>
      retireLater(() =>
        runOnUI(() => {
          "worklet";
          before.get()?.dispose();
          picture.get().dispose();
        })(),
      ),
    [before, picture],
  );
}
