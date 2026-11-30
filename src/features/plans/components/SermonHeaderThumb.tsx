import { Pressable } from "react-native";

import { controlHeight } from "@/theme";
import { FramedThumbnail, frameReach } from "@/ui/atoms/FramedThumbnail";

/**
 * Framed, a tap target tall — a little shorter than a header button, so it
 * sits in the header rather than over it — the artwork inside its ring.
 */
const ART_HEIGHT = controlHeight.hitTarget - frameReach("tappable") * 2;
const ART_WIDTH = (ART_HEIGHT * 16) / 9;

export type SermonHeaderThumbProps = {
  thumbnailUrl: string | null;
  /** Opens About this plan: the sermon, what the plan's about, and what you can do with it. */
  onPress: () => void;
  testID: string;
};

/**
 * The sermon's artwork in Plan Detail's header, at its right, as a show's
 * artwork names its page, in a thin light ring that says it can be tapped
 * (`FramedThumbnail`). Tapped, it opens About this plan. Nothing changes as
 * it's pressed.
 */
export function SermonHeaderThumb({ thumbnailUrl, onPress, testID }: SermonHeaderThumbProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel="About this plan"
      onPress={onPress}
    >
      <FramedThumbnail uri={thumbnailUrl} width={ART_WIDTH} look="tappable" />
    </Pressable>
  );
}
