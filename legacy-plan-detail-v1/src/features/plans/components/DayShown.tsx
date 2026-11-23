import { StyleSheet, View } from "react-native";

import { space } from "@/theme";
import { Button } from "@/ui/atoms/Button";
import { DisplayTitle } from "@/ui/typography/DisplayTitle";
import { MonoLabel } from "@/ui/typography/MonoLabel";
import { SerifTitle } from "@/ui/typography/SerifTitle";
import { SFProBody } from "@/ui/typography/SFProBody";
import type { ContinueLook, StageFit } from "../logic/plan-days";

export type DayShownProps = {
  title: string;
  /** What the title means, in one short line, written with it; none on a plan made before days had one. */
  summary: string | null;
  /** How long it takes — and when it finished: "11 MIN · FINISHED NOV 3". */
  meta: string;
  /** How the page fits the screen: the shortest sets the title a size down. */
  fit: StageFit;
  continueLook: ContinueLook;
  onContinue: () => void;
};

/**
 * The day shown on Plan Detail: its title, the page's H1, across the full
 * width, what it means in one short line under it, then how long it takes;
 * and its one way on, Continue, naming the step. Where you are shows on the
 * order under it, the stage you're on painted red. On the shortest screens the title drops
 * a size, so the whole day still fits. The sermon's art is in the header.
 */
export function DayShown({ title, summary, meta, fit, continueLook, onContinue }: DayShownProps) {
  const compact = fit === "compact";
  return (
    <View testID="plan-overview-day-shown" style={styles.day}>
      <View style={styles.titled}>
        {compact ? (
          <SerifTitle variant="feature" testID="plan-overview-day-title">
            {title}
          </SerifTitle>
        ) : (
          <DisplayTitle variant="page" testID="plan-overview-day-title">
            {title}
          </DisplayTitle>
        )}
        {summary ? (
          <SFProBody tone="textSupporting" testID="plan-overview-day-summary">
            {summary}
          </SFProBody>
        ) : null}
        <MonoLabel variant="labelTracked" tone="textMuted" testID="plan-overview-day-meta">
          {meta}
        </MonoLabel>
      </View>
      <Button
        testID="plan-overview-continue-button"
        label={continueLook.label}
        variant={continueLook.waiting ? "waiting" : "primary"}
        onPress={onContinue}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Its Continue a step further from its words than they are from each other: the words, then the way on.
  day: { gap: space[24] },
  titled: { gap: space[12] },
});
