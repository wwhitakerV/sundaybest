import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { FramedThumbnail } from "@/ui/atoms/FramedThumbnail";
import { MonoLabel } from "@/ui/typography/MonoLabel";

export type PlanFolioProps = {
  title: string;
  thumbnailUrl: string | null;
  /** The artwork's width, at its 16:9. */
  width: number;
  testID: string;
};

/**
 * A plan, small, as a magazine page's folio: its artwork, with no ring (it
 * isn't tapped), and its name in tracked capitals. Heads a plan's section on
 * Progress's lists, and says which plan a page or passage is from.
 */
export function PlanFolio({ title, thumbnailUrl, width, testID }: PlanFolioProps) {
  return (
    <View testID={testID} style={styles.folio}>
      <FramedThumbnail
        testID={`${testID}-artwork`}
        uri={thumbnailUrl}
        width={width}
        look="unpicked"
      />
      <MonoLabel variant="labelTracked" tone="text" numberOfLines={2} style={styles.name}>
        {title}
      </MonoLabel>
    </View>
  );
}

const styles = StyleSheet.create({
  folio: { flexDirection: "row", alignItems: "center", gap: space[12] },
  name: { flex: 1, textTransform: "uppercase" },
});
