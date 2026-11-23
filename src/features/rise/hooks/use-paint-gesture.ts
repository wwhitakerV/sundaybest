import { Gesture } from "react-native-gesture-handler";
import { runOnJS, type SharedValue } from "react-native-reanimated";

import { beginStroke, endStroke, moveStroke, type RiseGame } from "@/entities/rise";

/**
 * Painting on the board: a finger down, along, and lifted, each a stroke
 * step on the UI thread (`beginStroke`…), only while `enabled`. Each catches
 * its own error and says where: thrown there, it would abort the app.
 */
export function usePaintGesture(
  game: SharedValue<RiseGame>,
  enabled: boolean,
  onError: (where: string, message: string) => void,
) {
  return Gesture.Pan()
    .enabled(enabled)
    .minDistance(0)
    .onBegin((event) => {
      try {
        game.modify((value) => {
          "worklet";
          beginStroke(value, event.x, event.y);
          return value;
        });
      } catch (error) {
        runOnJS(onError)("begin", String(error));
      }
    })
    .onUpdate((event) => {
      try {
        game.modify((value) => {
          "worklet";
          moveStroke(value, event.x, event.y);
          return value;
        });
      } catch (error) {
        runOnJS(onError)("move", String(error));
      }
    })
    .onFinalize(() => {
      try {
        game.modify((value) => {
          "worklet";
          endStroke(value);
          return value;
        });
      } catch (error) {
        runOnJS(onError)("end", String(error));
      }
    });
}
