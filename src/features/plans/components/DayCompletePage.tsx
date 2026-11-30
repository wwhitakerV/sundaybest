import { useRef, useState } from "react";
import { View, type ScrollView } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import { tapFeedback } from "@/core/haptics/haptics";
import { usePinAnchors } from "@/hooks/use-pin-anchors";
import { useScrollGlide } from "@/hooks/use-scroll-glide";
import { useScrolledPast } from "@/hooks/use-scrolled-past";
import { useScrolling } from "@/hooks/use-scrolling";
import { motion } from "@/theme";
import { Arrive } from "@/ui/arrival/Arrive";
import { ArrivalContext } from "@/ui/arrival/arrival";
import { ContentPending } from "@/ui/molecules/ContentPending";
import { QuickCheckAnswersLabel, QuickCheckScore } from "@/entities/study";
import { PinnedHead } from "@/ui/organisms/PinnedHead";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import type { useDayComplete } from "../hooks/use-day-complete";
import { useFinishIntro } from "../hooks/use-finish-intro";
import { DAY_INTRO_HOLD_MS } from "../logic/finish-intro";
import { PlanAboutSheet } from "./PlanAboutSheet";
import { DayCompleteDock } from "./DayCompleteDock";
import { DayHero } from "./DayHero";
import { DayReview } from "./DayReview";

type Props = { view: ReturnType<typeof useDayComplete> };

/**
 * Day complete as it plays, from its opening on: the planet alone, rising in
 * and quickening as the day's markings are made, then settling into place;
 * the day done and its plan rise in under it, and the dock rises — "TODAY IN
 * REVIEW", tapped, glides a screen down to it with a tap, beside Done
 * (`useFinishIntro`). The page holds still until the dock's up. Below, the
 * day in review (`DayReview`), ending in its sermon, which opens About this plan
 * (`PlanAboutSheet`) — without resetting the plan, or its pages that open in
 * the plan's tab.
 */
export function DayCompletePage({ view }: Props) {
  const scroll = useRef<ScrollView>(null);
  const scrolled = useSharedValue(0);
  const intro = useFinishIntro(view.found && view.planet !== null, {
    holdMs: DAY_INTRO_HOLD_MS,
    bursts: false,
    plays: true,
  });
  const [dockUp, setDockUp] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const about = view.found ? view.about : null;
  const glide = useScrollGlide(scroll, motion.scrollCue.pageMs);
  // Where the first screen sits on the page: one screen down is its height. Scrolled past its
  // end, the planet rests: nothing's drawn while no one sees it.
  const [hero, setHero] = useState({ y: 0, height: Number.POSITIVE_INFINITY });
  const away = useScrolledPast(scrolled, hero.y + hero.height);
  // And while the page moves, so the scroll keeps every frame; it turns on once it's at rest.
  const moving = useScrolling();
  // The Quick Check's heading, held at the top as its answers scroll by.
  // Its score, then "YOUR ANSWERS", join the heading in turn.
  const pin = usePinAnchors(2);
  const quickCheck = view.found ? view.quickCheck : null;

  const title = view.dayNumber > 0 ? `Day ${view.dayNumber} done` : "Day complete";
  return (
    <ArrivalContext.Provider value={intro.arrival}>
      <ScrollScreen
        testID="day-complete-screen"
        scrollRef={scroll}
        locked={!dockUp}
        onScroll={(y) => scrolled.set(y)}
        scrollMotion={moving.handlers}
        overlay={
          <>
            {quickCheck && (
              <PinnedHead
                testID="day-complete-quick-check-pinned"
                scrolled={scrolled}
                anchors={pin.anchors}
                title={quickCheck.head}
                joins={[
                  <QuickCheckScore
                    key="score"
                    testID="day-complete-quick-check-pinned"
                    score={quickCheck.score}
                    dots={quickCheck.dots}
                  />,
                  <QuickCheckAnswersLabel
                    key="answers"
                    testID="day-complete-quick-check-pinned-answers"
                  />,
                ]}
              />
            )}
            {view.found && about && (
              <PlanAboutSheet
                visible={aboutOpen}
                onClose={() => setAboutOpen(false)}
                sermon={view.sermon}
                about={about}
                // Sharing the plan is to come: until it's built, Share this plan does nothing.
                onShare={() => undefined}
              />
            )}
          </>
        }
        {...(view.found && {
          footer: (
            <DayCompleteDock
              docked={intro.docked}
              scrolled={scrolled}
              onUp={() => setDockUp(true)}
              onCue={() => {
                tapFeedback();
                glide(scrolled.get(), hero.height);
              }}
              onDone={view.done}
            />
          ),
        })}
      >
        <DayHero
          title={title}
          dayTitle={view.found ? view.dayTitle : null}
          planet={view.found ? view.planet : null}
          intro={intro.planet}
          paused={away || moving.scrolling}
          onLayout={(event) => {
            const { y, height } = event.nativeEvent.layout;
            setHero({ y, height });
          }}
          pending={
            view.found ? null : <ContentPending testID="day-complete-content-pending" compact />
          }
        />
        {view.found && (
          <View onLayout={pin.on.container}>
            <Arrive from="below" order={2}>
              <DayReview
                passage={view.passage}
                wrote={view.wrote}
                quickCheck={view.quickCheck}
                upNext={view.upNext}
                sermon={view.sermon}
                {...(about && { onAbout: () => setAboutOpen(true) })}
                onChangeTranslation={view.changeTranslation}
                quickCheckPin={pin.on}
              />
            </Arrive>
          </View>
        )}
      </ScrollScreen>
    </ArrivalContext.Provider>
  );
}
