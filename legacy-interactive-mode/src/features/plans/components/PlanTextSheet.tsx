import { Fragment } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Brain, ChevronRight, Ear, Eye, Hand, Heart, Lock, Speech } from "lucide-react-native";

import type { BoardStation } from "@/features/formation";
import { controlHeight, iconSize, space, useTheme } from "@/theme";
import { Card } from "@/ui/atoms/Card";
import { Divider } from "@/ui/atoms/Divider";
import { BottomSheet } from "@/ui/organisms/BottomSheet";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { BoardOutlineDay } from "../logic/board-days";

/** The sheet's share of the screen: most of it, a plan being long. */
const HEIGHT_RATIO = 0.85;
/** Each faculty's icon, in the board's order: the object it rides as. */
const FACULTY_ICONS = [Eye, Ear, Brain, Hand, Speech, Heart] as const;

/** One faculty: its icon, its name over its question, a chevron — or, its day locked, muted and still. */
function FacultyRow({ station, onPress }: { station: BoardStation; onPress: () => void }) {
  const theme = useTheme();
  const Icon = FACULTY_ICONS[station.object] ?? Eye;
  const ink = station.locked ? theme.colors.textMuted : theme.colors.text;
  return (
    <Pressable
      testID={`plan-text-${station.key}`}
      accessibilityRole="button"
      accessibilityLabel={`${station.label}: ${station.title}`}
      accessibilityState={{ disabled: station.locked }}
      disabled={station.locked}
      onPress={onPress}
      style={styles.row}
    >
      <Icon size={iconSize.row} color={ink} strokeWidth={theme.icon.strokeWidth} />
      <View style={styles.copy}>
        <MonoLabel variant="label" tone={station.locked ? "textMuted" : "accent"}>
          {station.label}
        </MonoLabel>
        <SFProBody variant="rowDetail" tone={station.locked ? "textMuted" : "text"}>
          {station.title}
        </SFProBody>
      </View>
      {!station.locked && (
        <ChevronRight
          size={iconSize.chevron}
          color={theme.colors.textSupporting}
          strokeWidth={theme.icon.strokeWidthStrong}
        />
      )}
    </Pressable>
  );
}

/** A day: its number and title over its card of faculties, and when it opens if it's locked. */
function OutlineDay({ day, onJump }: { day: BoardOutlineDay; onJump: (at: number) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.day}>
      <View style={styles.head}>
        <SFProBody variant="label" tone="textSupporting">
          {`${day.day.label} · ${day.day.title}`}
        </SFProBody>
        {day.day.body && (
          <View style={styles.opens}>
            <Lock size={iconSize.pillChevron} color={theme.colors.textMuted} />
            <SFProBody variant="rowDetail" tone="textMuted">
              {day.day.body}
            </SFProBody>
          </View>
        )}
      </View>
      <Card kind="list" style={styles.card}>
        {day.faculties.map(({ station, at }, index) => (
          <Fragment key={station.key}>
            {index > 0 && <Divider />}
            <FacultyRow station={station} onPress={() => onJump(at)} />
          </Fragment>
        ))}
      </Card>
    </View>
  );
}

export type PlanTextSheetProps = {
  visible: boolean;
  onClose: () => void;
  outline: readonly BoardOutlineDay[];
  /** A faculty tapped: the board glides to its station. */
  onJump: (station: number) => void;
};

/**
 * The plan as text, opened from the board: every day in order, its six
 * faculties each its question — a tap glides the board there. A day not
 * open yet is muted, saying when it opens, and goes nowhere.
 */
export function PlanTextSheet({ visible, onClose, outline, onJump }: PlanTextSheetProps) {
  return (
    <BottomSheet
      testID="plan-text-sheet"
      accessibilityLabel="The plan"
      visible={visible}
      onClose={onClose}
      heightRatio={HEIGHT_RATIO}
    >
      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {outline.map((day) => (
          <OutlineDay key={day.day.key} day={day} onJump={onJump} />
        ))}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[24], paddingBottom: space[32] },
  day: { gap: space[8] },
  head: { gap: space[4] },
  opens: { flexDirection: "row", alignItems: "center", gap: space[4] },
  card: { overflow: "hidden" },
  row: {
    minHeight: controlHeight.row,
    flexDirection: "row",
    alignItems: "center",
    gap: space[16],
    paddingHorizontal: space[16],
    paddingVertical: space[12],
  },
  copy: { flex: 1, gap: space[4] },
});
