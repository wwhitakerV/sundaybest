import { useLayoutEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import { runOnJS, useAnimatedReaction } from "react-native-reanimated";

import { controlHeight, space, type FilmField } from "@/theme";
import { StatusBarTone } from "@/ui/organisms/status-bar/tone";
import type { PlanetPlace } from "../../hooks/planet-place";
import { useFilmClock } from "../../hooks/use-film-clock";
import { useFilmEntrance } from "../../hooks/use-film-entrance";
import { useFilmGestures } from "../../hooks/use-film-gestures";
import type { FilmStage } from "../../hooks/use-film-stage";
import { useInsets } from "../../hooks/use-insets";
import { useSettledScene } from "../../hooks/use-settled-scene";
import type { FilmScene } from "../../logic/film";
import { barSpans, topField } from "../../logic/film-chrome";
import { tapsMoveOn } from "../../logic/film-steps";
import { sceneBuilt } from "../../logic/film-window";
import { grownPlace } from "../../logic/grown-place";
import { FilmChrome } from "./FilmChrome";
import { SceneSlot } from "./SceneSlot";

/** The fields the status bar reads light on. */
const LIGHT_BAR: readonly FilmField[] = ["red", "redLight", "blue"];

/** The room the bars and the close take at the top, under the status bar. */
const CHROME = space[16] + controlHeight.headerButton + space[16];

type Props = {
  film: readonly FilmScene[];
  timeline: { starts: number[]; lengths: number[]; written: number[]; waitAt: number | null };
  scene: number;
  sample: boolean;
  /** Progress's film stage: the film sets it, and Progress's planet reads it. */
  stage: FilmStage;
  /** Where Progress's planet sits, under which the opening's and end card's words go. */
  place: PlanetPlace;
  instant: boolean;
  onScene: (scene: number) => void;
  onPick: () => void;
  onKeep: (picks: readonly string[]) => void;
  onTabBarAway: (away: boolean) => void;
  close: () => void;
};

/**
 * "What you covered", playing over Progress, round Progress's own planet —
 * never a copy of it: drawn under it, which stays where it is, the film
 * moving it only through Progress's stage (`FilmStage`): its spin, its
 * breath, fading as the story's colour covers it and coming back. The
 * film's first colour pours out of the planet (`FilmFlood`, drawn by
 * `FilmOverlay` from the tap) and the plan's name types in at the foot. Everything runs on one
 * clock (`useFilmClock`), on the UI thread: each scene in its own place
 * (`SceneSlot`), built ahead and never while a colour's blooming
 * (`sceneBuilt`), its colour blooming out of the planet on the very frame
 * its time comes; the bars and the close over it all (`FilmChrome`). The film
 * waits at its question until it's answered. It's tapped through as a
 * story is, and a finger held anywhere holds it (`useFilmGestures`); pulled
 * down, or closed from its X or end card, it closes back into the planet
 * (`useFilmEntrance`), the flood pulling back off Progress.
 * Under Reduce Motion nothing spins, floods, types or blooms; each scene is
 * simply there, in turn, and it closes at once.
 */
export function WhatYouCoveredFilm({ film, timeline, scene, sample, ...rest }: Props) {
  const { stage, place, instant, onScene, onPick, onKeep, onTabBarAway, close } = rest;
  const insets = useInsets();
  const { starts, lengths, written, waitAt } = timeline;
  const last = film.length - 1;
  const fields = film.map(({ field }) => field);
  const { paused, answered, stopped } = useFilmClock({
    time: stage.time,
    starts,
    written,
    endAt: (starts.at(last) ?? 0) + (lengths.at(last) ?? 0),
    waitAt,
    onScene,
  });
  const { time, leaving } = stage;
  // It's been running since the tap: the film's clock picks up there, with the flood. Once.
  useLayoutEffect(() => {
    stage.time.set(stage.sinceTap.get());
  }, [stage]);
  // Progress's planet follows this film from its first frame, and lets it go as it closes.
  useLayoutEffect(() => {
    stage.starts.set(starts);
    stage.lengths.set(lengths);
    stage.instant.set(instant);
    stage.active.set(true);
    return () => stage.active.set(false);
  }, [stage, starts, lengths, instant]);
  const { leave } = useFilmEntrance({
    time,
    stopped,
    leaving,
    instant,
    close,
    onTabBarAway,
  });
  const top = insets.top + CHROME;
  const touches = useFilmGestures({
    time,
    paused,
    stopped,
    steps: { starts, written, tappable: film.map(tapsMoveOn) },
    top,
    leave,
  });
  // One bar a part — a day told over several screens fills one — the end card left out.
  const bars = barSpans(
    film.slice(0, last).map(({ key, group }) => group ?? key),
    starts.slice(0, last),
    lengths.slice(0, last),
  );
  const atTop = useTopField(starts, fields, time);
  const settled = useSettledScene(time, starts);
  // The planet as it is through the film: grown down from its top.
  const grown = grownPlace(place, instant);
  const planetFoot = grown.y + grown.height - top;
  // Kept the same from render to render, so each scene's wash is set afresh only when the planet moves.
  const origin = useMemo(
    () => ({ x: grown.x + grown.width / 2, y: grown.y + grown.height / 2 }),
    [grown.x, grown.y, grown.width, grown.height],
  );
  const slotActions = { onPick, onKeep, onAnswered: () => answered.set(true), onDone: leave };

  return (
    // Its own gesture root, as every gesture in the app keeps.
    <GestureHandlerRootView style={styles.fill}>
      <GestureDetector gesture={touches}>
        <View testID="what-you-covered" accessibilityViewIsModal style={styles.fill}>
          <StatusBarTone light={LIGHT_BAR.includes(atTop)} />
          {film.map((each, index) =>
            sceneBuilt(index, scene, settled) ? (
              <SceneSlot
                key={each.key}
                scene={each}
                index={index}
                start={starts.at(index) ?? 0}
                time={time}
                instant={instant}
                active={index === scene}
                top={top}
                planetFoot={planetFoot}
                origin={origin}
                leaving={leaving}
                {...slotActions}
              />
            ) : null,
          )}
          <FilmChrome
            starts={starts}
            fields={fields}
            barStarts={bars.starts}
            barLengths={bars.lengths}
            time={time}
            sample={sample}
            spoken={atTop}
            top={insets.top + space[8]}
            leaving={leaving}
            instant={instant}
            close={leave}
          />
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

/**
 * The colour mostly at the top, for what can't fade with it: the status bar
 * (iOS can't fade it), and which of the close's colours VoiceOver reads. It
 * changes as the close and bars are halfway to the new colour.
 */
function useTopField(
  starts: readonly number[],
  fields: readonly FilmField[],
  time: FilmStage["time"],
): FilmField {
  const [field, setField] = useState<FilmField>(fields.at(0) ?? "white");
  useAnimatedReaction(
    () => topField(time.get(), starts, fields),
    (now, before) => {
      if (now !== before) runOnJS(setField)(now);
    },
    [starts, fields],
  );
  return field;
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill },
});
