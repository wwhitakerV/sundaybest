import { useEffect, useState } from "react";
import {
  Easing,
  ReduceMotion,
  runOnJS,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { motion } from "@/theme";
import type { ArrivalState } from "@/ui/arrival/arrival";
import { FINALE_SPEED } from "../logic/finish-intro";

const { riseMs, riseEase, settleMs, spin, wordsAfterBurstMs } = motion.finishIntro;
const { burstMs } = motion.planObject;
const gliding = Easing.bezier(...riseEase);
const reduceMotion = ReduceMotion.System;

export type FinishIntroOptions = {
  /** How long the planet's left alone once it's risen, before it settles. */
  holdMs: number;
  /** Its shell bursts once its markings are made and it has slowed (Plan complete). */
  bursts: boolean;
  /** Something plays: else the page is simply there (a finished plan seen before). */
  plays: boolean;
  /**
   * Whether the page has fully come in. Given, a page with nothing to play
   * still has its words come in, once it's up: its planet already there.
   */
  up?: boolean;
  /**
   * It rises into the screen's middle and settles into its place after (the
   * default); or, false, straight into its place, bursting there, its words
   * coming in a beat after its burst (`wordsAfterBurstMs`). Plan complete's.
   */
  settles?: boolean;
};

/**
 * A finish page's opening (`motion.finishIntro`): once its planet is drawn
 * (`ready`), it rises from the screen's foot, growing as it comes (`rise`,
 * 0–1). The moment it's there (`risen`) it quickens and its markings are made
 * (`finale.grow`, `finale.speed`); on Plan complete (`bursts`) it then slows
 * back to its own turn and its shell is let burst (`finale.burst`), and on
 * Day complete it slows as it settles. Left alone for `holdMs`, it settles
 * into its place (`settle`, 0–1) — `planet`, for `PlanetRoom`'s `intro` —
 * or, not `settles`, it rose straight into its place and its words come a
 * beat after its burst. Then
 * the page's words come in (`arrival`) and its dock rises (`docked`). With
 * nothing to `play`, or under Reduce Motion, it's all simply there — save,
 * when told whether the page is `up`, its words, which come in a frame after
 * it's up with its planet drawn.
 */
export function useFinishIntro(
  ready: boolean,
  { holdMs, bursts, plays, up, settles = true }: FinishIntroOptions,
) {
  const rise = useSharedValue(0);
  const settle = useSharedValue(0);
  const grow = useSharedValue(0);
  const speed = useSharedValue(1);
  // Risen straight into its place: when its words come, a beat after its burst.
  const words = useSharedValue(0);
  const [risen, setRisen] = useState(false);
  const [settled, setSettled] = useState(false);
  const [free, setFree] = useState(!bursts);

  useEffect(() => {
    if (!ready) return;
    const land = () => setSettled(true);
    if (!plays) {
      // Nothing to play: everything where it ends, at once.
      for (const value of [rise, settle, grow]) value.set(1);
      // Its words, waiting for the page to be up: let in a frame on, once each waiting one is made.
      if (up === true) {
        settle.set(withTiming(1, { duration: 0 }, (done) => done && runOnJS(land)()));
      }
      return;
    }
    const lift = () => setRisen(true);
    const letBurst = () => setFree(true);
    // In its place already, it never settles: its words wait only for its burst.
    if (!settles) settle.set(1);
    // Strong from its start, so the first marks show the moment it's there, then settling in.
    const growth = { duration: spin.growMs, easing: Easing.out(Easing.cubic), reduceMotion };
    rise.set(
      withTiming(1, { duration: riseMs, easing: gliding, reduceMotion }, (done) => {
        if (!done) return;
        // Started here, on the UI thread, so the markings begin the very frame it's there.
        grow.set(withTiming(1, growth));
        runOnJS(lift)();
      }),
    );
    // Quickening as it lands, with the markings; slowing once they're made (to burst) or as it settles.
    const fastFor = bursts ? spin.growMs - spin.quickenMs : holdMs - spin.quickenMs;
    speed.set(
      withSequence(
        // Begun just before it lands, eased, so arriving and turning are one movement.
        withDelay(
          riseMs - spin.leadMs,
          withTiming(FINALE_SPEED, {
            duration: spin.leadMs + spin.quickenMs,
            easing: Easing.inOut(Easing.quad),
          }),
        ),
        withDelay(
          fastFor,
          withTiming(1, { duration: spin.easeMs, easing: Easing.linear }, (done) => {
            if (!done) return;
            if (bursts) runOnJS(letBurst)();
            // Timed from the moment its burst is let go, on this thread, so the two keep together.
            if (!settles) {
              const after = bursts ? burstMs + wordsAfterBurstMs : wordsAfterBurstMs;
              words.set(
                withDelay(
                  after,
                  withTiming(1, { duration: 0 }, (ended) => {
                    if (ended) runOnJS(land)();
                  }),
                ),
              );
            }
          }),
        ),
      ),
    );
    if (!settles) return;
    settle.set(
      withDelay(
        riseMs + holdMs,
        withTiming(
          1,
          { duration: settleMs, easing: Easing.inOut(Easing.cubic), reduceMotion },
          (done) => {
            if (done) runOnJS(land)();
          },
        ),
        reduceMotion,
      ),
    );
  }, [ready, plays, up, holdMs, bursts, settles, rise, settle, grow, speed, words]);

  const arrival: ArrivalState =
    !plays && up === undefined ? "settled" : settled ? "arriving" : "waiting";
  return {
    planet: {
      rise,
      settle,
      risen: !plays || risen,
      inPlace: !settles,
      finale: { grow, speed, burst: !plays || free },
    },
    arrival,
    docked: !plays || settled,
  };
}
