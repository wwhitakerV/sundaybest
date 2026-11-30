import { ChevronUp } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { iconSize, space, useTheme } from "@/theme";
import { FramedThumbnail } from "@/ui/atoms/FramedThumbnail";
import { SFProBody } from "@/ui/typography/SFProBody";

/** The sermon's artwork in its row: big enough to know it, small beside its words. */
const SERMON_ART_WIDTH = 72;

export type SermonRowProps = {
  sermon: { title: string; channel: string | null; thumbnailUrl: string | null };
  /** Opens About this plan. */
  onPress: () => void;
  testID: string;
};

/**
 * The sermon a plan was made from, as a row to tap: its artwork in its thin
 * ring (`FramedThumbnail`), its title and church (when known), and an up chevron (the
 * sheet it opens rises, as the generation bar's does) — opening
 * About this plan. Nothing changes as it's pressed.
 */
export function SermonRow({ sermon, onPress, testID }: SermonRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={[sermon.title, sermon.channel].filter(Boolean).join(", ")}
      accessibilityHint="Opens About this plan"
      onPress={onPress}
      style={styles.row}
    >
      <FramedThumbnail uri={sermon.thumbnailUrl} width={SERMON_ART_WIDTH} look="tappable" />
      <View style={styles.words}>
        <SFProBody variant="listItem" numberOfLines={2}>
          {sermon.title}
        </SFProBody>
        {sermon.channel && (
          <SFProBody variant="rowDetail" tone="textSupporting" numberOfLines={1}>
            {sermon.channel}
          </SFProBody>
        )}
      </View>
      <ChevronUp
        size={iconSize.chevron}
        color={theme.colors.textMuted}
        strokeWidth={theme.icon.strokeWidthStrong}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space[16] },
  words: { flex: 1, gap: space[4] },
});
