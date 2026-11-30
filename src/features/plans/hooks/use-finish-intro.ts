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

const { riseMs, riseEase, settleMs, spin } = motion.finishIntro;
const gliding = Easing.bezier(...riseEase);
const reduceMotion = ReduceMotion.System;

export type FinishIntroOptions = {
  /** How long the planet's left alone once it's risen, before it settles. */
  holdMs: number;
  /** Its shell bursts once its markings are made and it has slowed (Plan complete). */
  bursts: boolean;
  /** Something plays: else the page is simply there (a finished plan seen before). */
  plays: boolean;
};

/**
 * A finish page's opening (`motion.finishIntro`): once its planet is drawn
 * (`ready`), it rises from the screen's foot, growing as it comes (`rise`,
 * 0–1). The moment it's there (`risen`) it quickens and its markings are made
 * (`finale.grow`, `finale.speed`); on Plan complete (`bursts`) it then slows
 * back to its own turn and its shell is let burst (`finale.burst`), and on
 * Day complete it slows as it settles. Left alone for `holdMs`, it settles
 * into its place (`settle`, 0–1) — `planet`, for `PlanetRoom`'s `intro`. Then
 * the page's words come in (`arrival`) and its dock rises (`docked`). With
 * nothing to `play`, or under Reduce Motion, it's all simply there.
 */
export function useFinishIntro(ready: boolean, { holdMs, bursts, plays }: FinishIntroOptions) {
  const rise = useSharedValue(0);
  const settle = useSharedValue(0);
  const grow = useSharedValue(0);
  const speed = useSharedValue(1);
  const [risen, setRisen] = useState(false);
  const [settled, setSettled] = useState(false);
  const [free, setFree] = useState(!bursts);

  useEffect(() => {
    if (!ready) return;
    if (!plays) {
      // Nothing to play: everything where it ends, at once.
      for (const value of [rise, settle, grow]) value.set(1);
      return;
    }
    const up = () => setRisen(true);
    const land = () => setSettled(true);
    const letBurst = () => setFree(true);
    // Strong from its start, so the first marks show the moment it's there, then settling in.
    const growth = { duration: spin.growMs, easing: Easing.out(Easing.cubic), reduceMotion };
    rise.set(
      withTiming(1, { duration: riseMs, easing: gliding, reduceMotion }, (done) => {
        if (!done) return;
        // Started here, on the UI thread, so the markings begin the very frame it's there.
        grow.set(withTiming(1, growth));
        runOnJS(up)();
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
            if (done && bursts) runOnJS(letBurst)();
          }),
        ),
      ),
    );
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
  }, [ready, plays, holdMs, bursts, rise, settle, grow, speed]);

  const arrival: ArrivalState = !plays ? "settled" : settled ? "arriving" : "waiting";
  return {
    planet: {
      rise,
      settle,
      risen: !plays || risen,
      finale: { grow, speed, burst: !plays || free },
    },
    arrival,
    docked: !plays || settled,
  };
}
