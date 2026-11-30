import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { Link, type Href } from "expo-router";
import Animated, { type AnimatedStyle } from "react-native-reanimated";
import { BookOpen, Lock } from "lucide-react-native";

import { space, useTheme } from "@/theme";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { VideoThumbnail } from "@/ui/atoms/VideoThumbnail";
import { PAGE_INSET } from "@/ui/organisms/Screen";
import { SFProBody } from "@/ui/typography/SFProBody";
import { BAR_ROW_HEIGHT, BAR_THUMB } from "../hooks/use-study-scroll";

type AnimatedViewStyle = StyleProp<AnimatedStyle<ViewStyle>>;

/** Its foot's hairline: the tab bar's own weight. */
const EDGE_WIDTH = 1;

export type StudyBarProps = {
  study: {
    title: string;
    /** "Day 2". */
    day: string;
    thumbnailUrl: string | null;
    waiting: boolean;
  };
  /** The status bar's height — the bar runs up behind it, white. */
  topInset: number;
  /** How far in it's come (from the scroll), and its thumbnail — shown once the artwork has flown into it. */
  style: AnimatedViewStyle;
  thumbStyle: AnimatedViewStyle;
  /** Its words and button: coming in only once the study's double rule reaches the screen's top. */
  wordsStyle: AnimatedViewStyle;
  /** Not while it's still coming in. */
  touchable: boolean;
  /** The plan, which the bar opens. */
  href: Href;
  onContinue: () => void;
};

/**
 * The featured study, once it's scrolled away: a white bar pinned to the top
 * of Home, up behind the status bar — the study's thumbnail, title and day,
 * and a book button to carry on with today — its foot a straight hairline,
 * as an iOS bar's, so it reads apart from the page scrolling under it. The
 * bar opens the plan.
 */
export function StudyBar({
  study,
  topInset,
  style,
  thumbStyle,
  wordsStyle,
  touchable,
  href,
  onContinue,
}: StudyBarProps) {
  const theme = useTheme();
  return (
    <Animated.View
      testID="home-tab-plan-bar"
      pointerEvents={touchable ? "box-none" : "none"}
      style={[styles.bar, style]}
    >
      {/* Its foot a straight hairline, so the bar reads apart from the page scrolling under it. */}
      <View
        testID="home-tab-plan-bar-edge"
        style={[
          styles.frame,
          {
            paddingTop: topInset,
            backgroundColor: theme.colors.background,
            borderBottomColor: theme.colors.hairline,
          },
        ]}
      >
        <View style={styles.row}>
          <Link href={href} asChild>
            <Pressable
              testID="home-tab-plan-bar-open"
              accessibilityRole="button"
              accessibilityLabel={`${study.title}, ${study.day}`}
              accessibilityHint="Opens the plan"
              style={styles.open}
            >
              <Animated.View testID="home-tab-plan-bar-thumbnail" style={thumbStyle}>
                <VideoThumbnail uri={study.thumbnailUrl} style={styles.thumbnail} />
              </Animated.View>
              <Animated.View style={[styles.words, wordsStyle]}>
                <SFProBody variant="listItem" numberOfLines={1}>
                  {study.title}
                </SFProBody>
                <SFProBody variant="detail" tone="textSupporting">
                  {study.day}
                </SFProBody>
              </Animated.View>
            </Pressable>
          </Link>
          <Animated.View style={wordsStyle}>
            <CompactButton
              testID="home-tab-plan-bar-continue"
              label={study.waiting ? `${study.day} tomorrow` : `Continue ${study.day}`}
              icon={study.waiting ? Lock : BookOpen}
              iconOnly
              tone={study.waiting ? "waiting" : "dark"}
              onPress={onContinue}
            />
          </Animated.View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { position: "absolute", top: 0, left: 0, right: 0 },
  frame: { borderBottomWidth: EDGE_WIDTH },
  row: {
    height: BAR_ROW_HEIGHT,
    paddingHorizontal: PAGE_INSET,
    flexDirection: "row",
    alignItems: "center",
    gap: space[14],
  },
  open: { flex: 1, flexDirection: "row", alignItems: "center", gap: space[14] },
  thumbnail: { width: BAR_THUMB.width, height: BAR_THUMB.height, borderRadius: BAR_THUMB.radius },
  words: { flex: 1, gap: space[2] },
});
