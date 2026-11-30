import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { CircleQuestionMark, Share } from "lucide-react-native";

import { FEATURE_ARTWORK_RADIUS } from "@/entities/plan";
import { controlHeight, iconSize, space, useTheme } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { Divider } from "@/ui/atoms/Divider";
import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";
import { BottomSheet } from "@/ui/organisms/BottomSheet";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import { PlanAbout, type PlanAboutProps } from "./PlanAbout";
import { PlanActions, type PlanActionsProps } from "./PlanActions";

/** Most of the screen: the sermon, then the overview, its Scriptures and its takeaways read at length. */
const HEIGHT_RATIO = 0.85;
/** The sheet's own inset each side, which its scroll reaches past to the sheet's edges. */
const SHEET_INSET = space[24];
/** The room the sheet keeps under its content (`BottomSheet`'s), which the footer's fill runs down through. */
const SHEET_FOOT = space[40];

export type PlanAboutSheetProps = {
  visible: boolean;
  onClose: () => void;
  sermon: {
    title: string;
    /** The YouTube channel that posted the sermon — none when the video doesn't say. */
    channel: string | null;
    thumbnailUrl: string | null;
  };
  /**
   * The plan's pages, fixed at the sheet's foot: its daily reminder (with when
   * it is) and how plans are made. None over a study (Day complete): they open
   * in the plan's tab, which a study covers.
   */
  actions?: PlanActionsProps["actions"];
  /** Resetting the plan: asked first. None where it isn't the moment for it (Day complete). */
  onReset?: () => void;
  /** Sharing the plan, under the sermon. */
  onShare: () => void;
  about: Omit<PlanAboutProps, "only" | "testID">;
};

/**
 * About this plan, opened from the sermon's artwork in Plan Detail's header —
 * the plan's home, a sheet over most of the screen with only its grabber at
 * the top. It opens on the sermon's art across its width (where the sermon
 * will play), its title and the channel that posted it beneath; then the
 * overview, the Scriptures it references and its key takeaways; and, apart
 * at the end, resetting the plan. Share this plan sits under the sermon, a
 * button plain to see. Its pages — the daily reminder, saying when
 * it is, and how plans are made — stay fixed at its foot (`PlanActions`). Its
 * scroll runs to the sheet's edges, so the takeaways' cards do too.
 */
export function PlanAboutSheet({
  visible,
  onClose,
  sermon,
  actions,
  onReset,
  onShare,
  about,
}: PlanAboutSheetProps) {
  const theme = useTheme();
  return (
    <BottomSheet
      testID="plan-overview-about-sheet"
      visible={visible}
      onClose={onClose}
      accessibilityLabel="About this plan"
      showTitle={false}
      heightRatio={HEIGHT_RATIO}
    >
      <View style={styles.body}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={styles.content}
        >
          <View style={styles.sermon}>
            <VideoThumbnail
              testID="plan-overview-sermon"
              uri={sermon.thumbnailUrl}
              style={styles.art}
            />
            <View style={styles.titled}>
              <SerifTitle variant="feature" accessibilityRole="header" testID="plan-overview-title">
                {sermon.title}
              </SerifTitle>
              {sermon.channel && (
                <SFProBody variant="rowDetail" tone="textSupporting" testID="plan-overview-channel">
                  {sermon.channel}
                </SFProBody>
              )}
            </View>
            <View style={styles.share}>
              <CompactButton
                testID="plan-overview-share-button"
                label="Share this plan"
                icon={Share}
                tone="dark"
                onPress={onShare}
              />
            </View>
          </View>
          <PlanAbout testID="plan-overview-about" {...about} />
          {/* Apart at the end, as iOS keeps an action that clears things: asked first. */}
          {onReset && (
            <View style={styles.reset}>
              <Divider />
              <Pressable
                testID="plan-overview-action-reset"
                accessibilityRole="button"
                accessibilityLabel="Reset plan"
                onPress={onReset}
                style={styles.resetButton}
              >
                <SFProBody tone="text">Reset plan</SFProBody>
                {/* Lucide keeps its own testID from React Native, so this carries it. */}
                <View testID="plan-overview-action-reset-help">
                  <CircleQuestionMark
                    size={iconSize.chevron}
                    color={theme.colors.textSupporting}
                    strokeWidth={theme.icon.strokeWidth}
                  />
                </View>
              </Pressable>
            </View>
          )}
        </ScrollView>
        {actions && (
          <>
            {/* A footer, fixed, black to the sheet's bottom edge, the content scrolling under it;
        its buttons outlined in a faint white, their words and icons white. */}
            <View style={[styles.footer, { backgroundColor: theme.colors.controlPrimary }]}>
              <View style={styles.footerButtons}>
                <PlanActions actions={actions} />
              </View>
            </View>
          </>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  // Out past the sheet's inset to its edges, the content inset within — so a deck can run edge to edge.
  scroll: { flex: 1, marginHorizontal: -SHEET_INSET },
  content: { paddingHorizontal: SHEET_INSET, paddingBottom: space[24], gap: space[32] },
  sermon: { gap: space[16] },
  art: { width: "100%", aspectRatio: 16 / 9, borderRadius: FEATURE_ARTWORK_RADIUS },
  titled: { gap: space[4] },
  share: { alignItems: "flex-start" },
  reset: { gap: space[8] },
  // Its words, then the question mark beside them: what a reset does is asked before it happens.
  resetButton: {
    minHeight: controlHeight.hitTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: space[8],
  },
  // Out to the sheet's edges, so its hairline runs the sheet's full width; the buttons inset within.
  // Out to the sheet's sides and down through its foot, so its fill runs edge to edge and to the bottom.
  footer: {
    marginHorizontal: -SHEET_INSET,
    marginBottom: -SHEET_FOOT,
    paddingBottom: SHEET_FOOT,
    paddingTop: space[16],
  },
  footerButtons: { paddingHorizontal: SHEET_INSET },
});
