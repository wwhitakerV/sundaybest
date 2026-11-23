import { useImperativeHandle } from "react";
import { Pressable, Text, View } from "react-native";

import type { StageBoardProps } from "@/features/formation/components/StageBoard";
import type { TrackBoardProps } from "@/features/formation/components/TrackBoard";

/**
 * The plan boards, standing in for `StageBoard` and `TrackBoard` — drawn
 * with Skia, which Jest can't draw — saying what they were given and
 * recording every station they're sent to:
 *
 *     jest.mock("@/features/formation/components/StageBoard", () =>
 *       jest.requireActual("@tests/mocks/plan-board"),
 *     );
 *     jest.mock("@/features/formation/components/TrackBoard", () =>
 *       jest.requireActual("@tests/mocks/plan-board"),
 *     );
 */
const sentTo: number[] = [];

/** Every station the board was asked to glide to, in order. */
export function boardSentTo(): readonly number[] {
  return sentTo;
}

export function forgetBoardMoves(): void {
  sentTo.length = 0;
}

export function PlanBoard({
  title,
  stations,
  start,
  onAbout,
  onOpenText,
  ref,
  testID,
}: PlanBoardProps) {
  useImperativeHandle(ref, () => ({ goTo: (station: number) => void sentTo.push(station) }), []);
  return (
    <View testID={testID}>
      <Text testID={`${testID}-title`}>{title}</Text>
      <Text testID={`${testID}-start`}>{stations[start]?.key}</Text>
      <Text testID={`${testID}-count`}>{stations.length}</Text>
      <Pressable testID={`${testID}-about`} onPress={onAbout} />
      <Pressable testID={`${testID}-text`} onPress={onOpenText} />
    </View>
  );
}

/** The stage: what it opens on, and its centrepiece tapped (`-open`), as Begin would. */
export function StageBoard({ title, opening, stations, start, onOpen, ref, testID }: StageBoardProps) {
  useImperativeHandle(ref, () => ({ goTo: (station: number) => void sentTo.push(station) }), []);
  return (
    <View testID={testID}>
      <Text testID={`${testID}-title`}>{title}</Text>
      <Text testID={`${testID}-opening`}>{opening ? "opening" : "settled"}</Text>
      <Text testID={`${testID}-start`}>{stations[start]?.key}</Text>
      <Text testID={`${testID}-count`}>{stations.length}</Text>
      <Pressable testID={`${testID}-open`} onPress={() => onOpen(start)} />
    </View>
  );
}
