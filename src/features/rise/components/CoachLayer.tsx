import { StyleSheet, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight, ArrowUp, Play } from "lucide-react-native";

import type { RiseGame } from "@/entities/rise";
import { space } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { Sticker } from "@/ui/atoms/Sticker";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import type { CoachStep } from "../logic/coach";
import { POINTER, type CoachPointer } from "../logic/coach-pointer";
import { CoachWords } from "./CoachWords";
import { GhostPaint } from "./GhostPaint";

/** The sticker's turn: stuck on by hand, as Home's are. */
const STICKER_TILT = -4;

export type CoachLayerProps = {
  game: SharedValue<RiseGame>;
  step: CoachStep;
  copy: { title: string; detail: string; action: string | null } | null;
  pointer: CoachPointer | null;
  lineY: number;
  onContinue: () => void;
  onPlayDay: () => void;
  onError: (where: string, message: string) => void;
};

/**
 * The practice coach over the board, the board left in full colour: its
 * words large in the sky (`CoachWords`); at the freeze, a "draw any mark on
 * the wrong one" sticker under the wrong answer, pointing up at it, and a
 * ghost finger drawing a mark on it in the game's own paint (`GhostPaint`) —
 * at the second, the same on the right answer, "mark this one, just this
 * once", to show a wrong pick's splat; on the save, the splat and at
 * the end, a button at the foot. Nothing in it is in the way of painting.
 */
export function CoachLayer({
  game,
  step,
  copy,
  pointer,
  lineY,
  onContinue,
  onPlayDay,
  onError,
}: CoachLayerProps) {
  const insets = useSafeAreaInsets();
  const action =
    copy?.action && (step === "saved" || step === "splat" || step === "ready")
      ? {
          label: copy.action,
          icon: step === "ready" ? Play : ArrowRight,
          testID: step === "ready" ? "rise-coach-play" : "rise-coach-continue",
          onPress: step === "ready" ? onPlayDay : onContinue,
        }
      : null;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {pointer && (
        <GhostPaint
          game={game}
          wrong={pointer.wrong}
          paint={pointer.paint}
          dabs={pointer.dabs}
          path={pointer.path}
          onError={onError}
        />
      )}
      {pointer && (
        <View
          pointerEvents="none"
          style={[
            styles.sticker,
            { left: pointer.sticker.centerX - POINTER.stickerHalf, top: pointer.sticker.top },
          ]}
        >
          <Sticker
            testID="rise-coach-sticker"
            label={
              step === "pick" ? "MARK THIS ONE\nJUST THIS ONCE" : "DRAW ANY MARK\nON THE WRONG ONE"
            }
            icon={ArrowUp}
            stacked
            tilt={STICKER_TILT}
          />
        </View>
      )}
      {copy && <CoachWords title={copy.title} detail={copy.detail} lineY={lineY} />}
      {action && (
        <View style={[styles.foot, { paddingBottom: insets.bottom + space[16] }]}>
          <Button
            testID={action.testID}
            label={action.label}
            icon={action.icon}
            onPress={action.onPress}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The sticker's room, centred under the wrong answer.
  sticker: { position: "absolute", width: POINTER.stickerHalf * 2, alignItems: "center" },
  foot: { position: "absolute", left: PAGE_INSET, right: PAGE_INSET, bottom: 0 },
});
