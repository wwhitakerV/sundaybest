import { StyleSheet, View } from "react-native";
import { Plus, Share, X } from "lucide-react-native";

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
 * Add sermon and Share under it; and Progress's rows for this plan. The
 * first time, the planet rises in alone, its last day's markings made as it
 * turns quickly, then slows and breaks open, the cross rising; then it
 * settles and the rest comes in (`useFinishIntro`). Seen before, the page is
 * simply there, the planet open.
 */
export function PlanCompletePage({ view }: Props) {
  // A finished plan seen before is shown open, the page simply there.
  const plays = view.found ? (view.planet?.plays ?? true) : true;
  const intro = useFinishIntro(view.found && view.planet !== null, {
    holdMs: PLAN_INTRO_HOLD_MS,
    bursts: true,
    plays,
  });

  return (
    <ArrivalContext.Provider value={intro.arrival}>
      <ScrollScreen testID="plan-complete-screen" fixed>
        <View style={styles.page}>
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
                      testID="plan-complete-add-sermon-button"
                      label="Add sermon"
                      icon={Plus}
                      tone="dark"
                      minWidth={BUTTON_WIDTH}
                      onPress={view.addSermon}
                    />
                    <CompactButton
                      testID="plan-complete-share-button"
                      label="Share"
                      icon={Share}
                      tone="soft"
                      minWidth={BUTTON_WIDTH}
                      onPress={view.share}
                    />
                  </View>
                }
              />
              <Arrive from="below" order={2}>
                <ProgressRows {...view.rows} />
              </Arrive>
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
