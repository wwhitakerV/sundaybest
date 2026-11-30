import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight } from "lucide-react-native";

import { iconSize, pillHitSlop, space, useTheme } from "@/theme";
import { RuledSection } from "@/ui/molecules/RuledSection";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifBody } from "@/ui/typography/SerifBody";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import { Span } from "@/ui/typography/Span";
import type { PinHandlers } from "@/hooks/use-pin-anchors";

export type ReflectionBodyProps = {
  head: string;
  question: string;
  answer: string;
  /** "You wrote · Thursday, September 24". */
  wrote: string;
  lines: readonly { writtenOn: string; label: string; text: string }[];
  /** "Open Day 3". */
  dayLabel: string;
  onOpenDay: () => void;
  pin: PinHandlers;
};

/**
 * A reflection, as a section of its page: its day and passage as the label,
 * then what was asked in the question face, what was written in the serif
 * italic under the day it was written, each line added since under its date,
 * and a quiet way to the day's reflection in its study.
 */
export function ReflectionBody({
  head,
  question,
  answer,
  wrote,
  lines,
  dayLabel,
  onOpenDay,
  pin,
}: ReflectionBodyProps) {
  const theme = useTheme();
  return (
    <RuledSection
      testID="reflection-day"
      title={head}
      onLayout={pin.section}
      onHeadLayout={pin.head}
      onBodyLayout={pin.body}
    >
      <SerifTitle variant="quiz" testID="reflection-question">
        {question}
      </SerifTitle>
      <View style={styles.part}>
        <Label>{wrote}</Label>
        <SerifBody variant="standfirst" testID="reflection-answer">
          <Span italic>{answer}</Span>
        </SerifBody>
      </View>
      {lines.map((line) => (
        <View key={line.writtenOn} style={styles.part}>
          <Label>{line.label}</Label>
          <SerifBody variant="line">{line.text}</SerifBody>
        </View>
      ))}
      <Pressable
        testID="reflection-open-day"
        accessibilityRole="button"
        accessibilityLabel={dayLabel}
        hitSlop={pillHitSlop}
        onPress={onOpenDay}
        style={styles.link}
      >
        <SFProBody variant="rowDetailStrong">{dayLabel}</SFProBody>
        <ChevronRight
          size={iconSize.pillChevron}
          color={theme.colors.text}
          strokeWidth={theme.icon.strokeWidthStrong}
        />
      </Pressable>
    </RuledSection>
  );
}

function Label({ children }: { children: string }) {
  return (
    <MonoLabel variant="labelTracked" tone="textSupporting" style={styles.caps}>
      {children}
    </MonoLabel>
  );
}

const styles = StyleSheet.create({
  part: { gap: space[8] },
  caps: { textTransform: "uppercase" },
  link: { flexDirection: "row", alignItems: "center", gap: space[4], alignSelf: "flex-start" },
});
