import { useEffect } from "react";
import { View } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import type { RiseGame } from "../logic/rise-rules";
import { QuestionLine } from "./QuestionLine";
import { RiseBoard } from "./RiseBoard";
import { RiseFingertip } from "./RiseFingertip";

export type RiseStillBoardProps = {
  game: RiseGame;
  /** Where a finger is on it, if one acts. */
  finger: { x: number; y: number } | null;
  /** The question asked on it, under its line — or none. */
  question?: string | null;
  width: number;
  height: number;
  onError: (where: string, message: string) => void;
  testID?: string;
};

/**
 * A still of the game (`riseKeyArt`, today's board): the board as it was at a
 * moment, drawn once — its question under the line, and a fingertip where it
 * acts. Nothing runs while it shows; a new `game` redraws it in place.
 */
export function RiseStillBoard({
  game,
  finger,
  question = null,
  width,
  height,
  onError,
  testID,
}: RiseStillBoardProps) {
  const board = useSharedValue(game);
  useEffect(() => {
    board.set(game);
  }, [game, board]);
  return (
    <View testID={testID} pointerEvents="none" style={{ width, height }}>
      {question && <QuestionLine question={question} lineY={game.stage.lineY} />}
      <RiseBoard game={board} width={width} height={height} onError={onError} />
      {finger && <RiseFingertip x={finger.x} y={finger.y} />}
    </View>
  );
}
