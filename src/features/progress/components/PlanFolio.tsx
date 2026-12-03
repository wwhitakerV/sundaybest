import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { FramedThumbnail } from "@/ui/atoms/FramedThumbnail";
import { SFProBody } from "@/ui/typography/SFProBody";

/** The one size a plan's artwork is drawn at on Progress's pages: 56pt wide, at its 16:9. */
const FOLIO_WIDTH = 56;

export type PlanFolioProps = {
  title: string;
  thumbnailUrl: string | null;
  /** No artwork, for a plan that's no longer the reader's. */
  bare?: boolean;
  testID: string;
};

/**
 * A plan, small, as a magazine page's folio: its artwork, with no ring (it
 * isn't tapped), and its name beside it, firm. Heads a plan's section on
 * Progress's lists, and says which plan a page or passage is from.
 */
export function PlanFolio({ title, thumbnailUrl, bare = false, testID }: PlanFolioProps) {
  return (
    <View testID={testID} style={styles.folio}>
      {!bare && (
        <FramedThumbnail
          testID={`${testID}-artwork`}
          uri={thumbnailUrl}
          width={FOLIO_WIDTH}
          look="unpicked"
        />
      )}
      <SFProBody variant="rowDetailStrong" numberOfLines={1} style={styles.name}>
        {title}
      </SFProBody>
    </View>
  );
}

const styles = StyleSheet.create({
  folio: { flexDirection: "row", alignItems: "center", gap: space[12] },
  name: { flex: 1 },
});
