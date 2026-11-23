import { StyleSheet, View } from "react-native";

import type { StudyPrayer } from "../types";
import { PrayerHeading } from "@/entities/study";
import { space } from "@/theme";
import { StudyFollow } from "./StudyFollow";
import { StudyEnter } from "./StudyEnter";
import { SerifBody } from "@/ui/typography/SerifBody";

export type PrayStepProps = {
  prayer: StudyPrayer;
};

/** Daily Study's Pray step: the day's prayer, under its title — the step tracker says it's Pray. */
export function PrayStep({ prayer }: PrayStepProps) {
  return (
    <View testID="study-pray-body" style={styles.body}>
      <StudyEnter order={1}>
        <PrayerHeading title={prayer.title} />
      </StudyEnter>
      <StudyFollow>
        <SerifBody>{prayer.text}</SerifBody>
      </StudyFollow>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[16] },
});
