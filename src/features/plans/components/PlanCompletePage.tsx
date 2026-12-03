import { StyleSheet, View } from "react-native";
import { RotateCcw, Share, X } from "lucide-react-native";

import { PlanFeature, ProgressRows } from "@/features/progress";
import { space } from "@/theme";
import { Arrive } from "@/ui/arrival/Arrive";
import { ArrivalContext } from "@/ui/arrival/arrival";
import { CompactButton } from "@/ui/atoms/CompactButton";
import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { ContentPending } from "@/ui/molecules/ContentPending";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { SFProTitle } from "@/ui/typography/SFProTitle";
import { useFinishIntro } from "../hooks/use-finish-intro";
import type { usePlanComplete } from "../hooks/use-plan-complete";
import { PLAN_INTRO_HOLD_MS } from "../logic/finish-intro";

/** The buttons under the planet: each hugs its words, at least this wide. */
const BUTTON_WIDTH = 110;

type Props = { view: ReturnType<typeof usePlanComplete> };

/**
 * Plan complete as it plays (`PlanCompleteScreen`), laid out as Progress is:
 * "Plan complete." and its close; the plan's title and church; its planet;
 * Reset plan and Share under it; and Progress's rows for this plan. The
 * first time, the planet rises in alone, its last day's markings made as it
 * turns quickly, then slows and breaks open, the cross rising; then it
 * settles and the rest comes in (`useFinishIntro`). Seen before, the planet
 * is simply there, open, and the rest comes in once the page is up. The rest
 * comes as a waterfall: above the planet, "Plan complete." and its close,
 * then the title; below it, the buttons, then each row.
 */
export function PlanCompletePage({ view }: Props) {
  // A finished plan seen before is shown open, the page simply there.
  const plays = view.found ? (view.planet?.plays ?? true) : true;
  const known = view.found && view.planet !== null;
  // Its title and close wait while the plan and its planet are on their way — a moment, hidden
  // then all the same — so the close is made once and comes in once; drawn as the plan's on its
  // way, it was taken away as the plan came and brought in again with its planet.
  const headShown = known || (!view.found && !view.loading);
  const intro = useFinishIntro(known, {
    holdMs: PLAN_INTRO_HOLD_MS,
    bursts: true,
    plays,
    up: view.up,
    // Straight into its place, bursting there: nothing moves after but the words coming in.
    settles: false,
  });

  return (
    <ArrivalContext.Provider value={intro.arrival}>
      <ScrollScreen testID="plan-complete-screen" fixed>
        <View style={styles.page}>
          {headShown && (
            <Arrive from="above" order={0}>
              <View style={styles.head}>
                <SFProTitle variant="screen" accessibilityRole="header">
                  Plan complete.
                </SFProTitle>
                <HeaderIconButton
                  testID="plan-complete-close-button"
                  icon={X}
                  accessibilityLabel="Close"
                  onPress={view.close}
                />
              </View>
            </Arrive>
          )}
          {view.found ? (
            <>
              <PlanFeature
                testID="plan-complete-feature"
                title={view.title}
                church={view.church}
                planet={view.planet}
                {...(plays && { intro: intro.planet })}
                foot={
                  <View style={styles.actions}>
                    <CompactButton
                      testID="plan-complete-reset-button"
                      label="Reset plan"
                      icon={RotateCcw}
                      tone="light"
                      minWidth={BUTTON_WIDTH}
                      onPress={view.reset}
                    />
                    <CompactButton
                      testID="plan-complete-share-button"
                      label="Share"
                      icon={Share}
                      tone="dark"
                      minWidth={BUTTON_WIDTH}
                      onPress={view.share}
                    />
                  </View>
                }
              />
              {/* Its rows rise in one after another, after the buttons above them. */}
              <ProgressRows {...view.rows} arriveFrom={3} />
            </>
          ) : (
            <ContentPending testID="plan-complete-content-pending" compact />
          )}
        </View>
      </ScrollScreen>
    </ArrivalContext.Provider>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, gap: space[24] },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  actions: { flexDirection: "row", justifyContent: "center", gap: space[12] },
});
