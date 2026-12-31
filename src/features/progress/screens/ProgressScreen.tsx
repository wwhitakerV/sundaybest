import { useContext, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { space } from "@/theme";
import { SkeletonHandoff } from "@/ui/molecules/SkeletonHandoff";
import { getFootAboveTabBar } from "@/ui/organisms/frame-edges";
import { ScreenLoadError } from "@/ui/organisms/ScreenLoadError";
import { ScrollScreen } from "@/ui/organisms/ScrollScreen";
import { SFProTitle } from "@/ui/typography/SFProTitle";
import { ExploreFoot } from "../components/ExploreFoot";
import { FilmOverlay } from "../components/film/FilmOverlay";
import { measureOnScreen } from "@/ui/measure-on-screen";
import { PlanFeature } from "../components/PlanFeature";
import { PLAN_SHELF_HEIGHT, PlanShelf } from "../components/PlanShelf";
import { ProgressPlanet } from "../components/ProgressPlanet";
import { StoryButton } from "../components/StoryButton";
import { ProgressRows } from "../components/ProgressRows";
import { WeekSkeleton } from "../components/WeekSkeleton";
import { useProgressView } from "../hooks/use-progress-view";

/** Between the rows and the floating tab bar, as on every Settings page. */
const TAB_BAR_GAP = space[24];

/**
 * Progress, a personal journal worth coming back to: its title; the reader's plans as a shelf to pick from, when there's more than
 * one (`PlanShelf`); the plan featured on a light card — its dates, title and church, and
 * SundayBest's plan object, its edge lit red as far as the plan's done
 * (`PlanFeature`) — and under it what the reader has gathered in all. It fits
 * the screen and never scrolls; the rows end 24pt above the tab bar. Its
 * planet is drawn over the page, in its room's place (`ProgressPlanet`), so
 * "What you covered" opens between them (`FilmOverlay`): the page under the
 * film, the very same planet over it.
 */
export function ProgressScreen() {
  const view = useProgressView();
  const insetBottom = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const root = useRef<View>(null);

  if (view.error) {
    return (
      <ScreenLoadError
        testID="progress-load-error"
        title="Couldn't load Progress"
        onRetry={view.retry}
      />
    );
  }

  const { film, planetPlace, storyPlace } = view;
  return (
    <View
      ref={root}
      style={styles.fill}
      onLayout={() => measureOnScreen(root.current, view.placeScreen)}
    >
      {/* Under the film while it's open: VoiceOver reads only the film. */}
      <View
        style={styles.fill}
        accessibilityElementsHidden={film !== null}
        importantForAccessibility={film ? "no-hide-descendants" : "auto"}
      >
        <ScrollScreen
          testID="progress-screen"
          fixed
          contentStyle={{ paddingBottom: getFootAboveTabBar(insetBottom, TAB_BAR_GAP) }}
        >
          <SkeletonHandoff
            testID="progress-handoff"
            fill
            pending={view.loading}
            skeleton={<WeekSkeleton testID="progress-content-pending" />}
          >
            <View style={styles.page}>
              <SFProTitle variant="screen" accessibilityRole="header">
                Progress.
              </SFProTitle>
              {/* With one plan the shelf's room is kept, empty: the planet is the same size either way. */}
              {view.shelf ? (
                <PlanShelf plans={view.shelf} picked={view.featuredId} onPick={view.pickPlan} />
              ) : (
                <View style={{ height: PLAN_SHELF_HEIGHT }} />
              )}
              {view.feature ? (
                <PlanFeature
                  title={view.feature.title}
                  church={view.feature.church}
                  facts={view.feature.explored}
                  // Drawn over the page (`ProgressPlanet`): its room here is kept for it, empty.
                  planet={null}
                  // The screen measured with it, at the same moment: the planet's place is the one between.
                  onPlanetPlace={(place) => {
                    view.placePlanet(place);
                    measureOnScreen(root.current, view.placeScreen);
                  }}
                  foot={
                    <ExploreFoot
                      onPlace={(place) => {
                        view.placeStory(place);
                        measureOnScreen(root.current, view.placeScreen);
                      }}
                    />
                  }
                />
              ) : (
                <View style={styles.fill} />
              )}
              {/* Anchored at the foot on every iPhone: the plan above takes what's left. */}
              {view.rows && (
                <View testID="progress-totals" style={styles.totals}>
                  <ProgressRows {...view.rows} />
                </View>
              )}
            </View>
          </SkeletonHandoff>
        </ScrollScreen>
      </View>
      {film && (
        <FilmOverlay
          // Each opening a new film, made afresh (`useFilmOverProgress`'s sessions).
          key={film.session}
          planId={film.planId}
          stage={view.stage}
          place={view.filmPlace}
          onClose={view.closeFilm}
          onTabBarAway={view.setTabBarAway}
        />
      )}
      {/* Always last: over the page and over the film, the one planet, never drawn afresh. */}
      {!view.loading && view.planet && planetPlace && (
        <ProgressPlanet
          planet={view.planet}
          place={planetPlace}
          stage={view.stage}
          filmOpen={film !== null}
          onPress={view.explore}
        />
      )}
      {/* Over the planet, which reaches past its room broken open: Your story, until the film opens. */}
      {!view.loading && view.feature && storyPlace && film === null && (
        <StoryButton place={storyPlace} onExplore={view.explore} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, gap: space[24] },
  fill: { flex: 1 },
  // Over the page's gap: the plan above and every plan's totals set clearly apart.
  totals: { marginTop: space[12] },
});
