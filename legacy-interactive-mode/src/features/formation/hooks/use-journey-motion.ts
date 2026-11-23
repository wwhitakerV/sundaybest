import { useCallback, useEffect, useMemo, useState } from "react";
import { Gesture } from "react-native-gesture-handler";
import {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useFrameCallback,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { useReduceMotion } from "@/core/accessibility/use-reduce-motion";
import { selectionFeedback } from "@/core/haptics/haptics";
import { journeyAt, type JourneyLayout } from "../logic/day-band";
import { gateAhead, isOnGate, journeyPull, journeySettle } from "../logic/journey-stops";
import { rubberBanded } from "../logic/formation-track";
import { INSIDE_STIFFNESS, ZOOM_SCROLL, insideEnd, insideSettle } from "../logic/journey-motion";

/** How far ahead a throw is projected (s), as iOS projects a scroll's end, and the least speed that always moves it on. */
const THROW = { projectS: 0.3, least: 0.6 };
/** A critically damped pull's top speed from rest, of its stiffness's root and the distance: a gentle pull starts no faster than it would reach. */
const PULL_PEAK = 0.37;
/** How firmly the page settles within a day. */
const PAGE_STIFFNESS = 42;
/** How long a faculty's blocks take to clear before it zooms out by itself (ms). */
const CLEAR_MS = 160;
/** The first open: the drawing draws in, bottom up, over this long. */
const DRAW_IN_MS = 1500;

/** What's moving: nothing, a finger, or itself. */
const REST = 0;
const DRAG = 1;
const THROWN = 2;
/** What a scroll is moving: not decided, the page, inside a faculty, or nothing (it only finished the writing). */
const UNDECIDED = 0;
const PAGE = 1;
const INSIDE = 2;
const HELD = 3;

/**
 * The journey's one scroll: the page (`position`, days and bands), and from a
 * faculty still to do, on into it (`inside`, `journey-motion`). A finger moves
 * either one to one, and a throw settles. Nothing scrolls past a faculty still
 * to do, or past a faculty's last block. A scroll on while a block's being
 * written (`writing`), either way, only hurries the writing (`skips` counts them). `open`
 * plays the zoom by itself; `close` plays it out, optionally to another place.
 */
export function useJourneyMotion(step: number, layout: JourneyLayout, start: number) {
  const reduceMotion = useReduceMotion();
  const raw = useSharedValue(start);
  const position = useSharedValue(start);
  const insideRaw = useSharedValue(0);
  const inside = useSharedValue(0);
  const speed = useSharedValue(0);
  const target = useSharedValue(start);
  const mode = useSharedValue(REST);
  const surface = useSharedValue(PAGE);
  const route = useSharedValue(UNDECIDED);
  const dragFrom = useSharedValue(0);
  const limit = useSharedValue(0);
  const writing = useSharedValue(false);
  const skips = useSharedValue(0);
  const clearing = useSharedValue(0);
  // How many pages the faculty in hand has: one until they're measured.
  const pageCount = useSharedValue(1);
  const drawIn = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    drawIn.set(
      withTiming(1, {
        duration: reduceMotion ? 0 : DRAW_IN_MS,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [drawIn, reduceMotion]);

  useFrameCallback((frame) => {
    const dt = Math.min(0.05, (frame.timeSincePreviousFrame ?? 16) / 1000);
    if (mode.get() === THROWN) {
      const within = surface.get() === INSIDE;
      const at = within ? insideRaw.get() : raw.get();
      const firm = within ? INSIDE_STIFFNESS : journeyPull(at, target.get(), PAGE_STIFFNESS, layout);
      const toward = firm * (target.get() - at) - 2 * Math.sqrt(firm) * speed.get();
      speed.set(speed.get() + toward * dt);
      let next = at + speed.get() * dt;
      if (Math.abs(target.get() - next) < 0.002 && Math.abs(speed.get()) < 0.05) {
        next = target.get();
        speed.set(0);
        mode.set(REST);
      }
      if (within) insideRaw.set(next);
      else raw.set(next);
    }
    const before = position.get();
    const next = rubberBanded(raw.get(), layout.last);
    if (next !== before) {
      const passed =
        Math.round(journeyAt(next, layout).shown) !== Math.round(journeyAt(before, layout).shown);
      if (passed) runOnJS(selectionFeedback)();
      position.set(next);
    }
    inside.set(Math.max(0, rubberBanded(insideRaw.get(), insideEnd(pageCount.get()))));
  });

  const pan = useMemo(() => {
    const letGo = (thrown: number) => {
      "worklet";
      const moved = Math.abs(thrown) > THROW.least;
      const projected = thrown * THROW.projectS;
      const firmFor = (from: number, to: number) => {
        "worklet";
        return route.get() === INSIDE ? INSIDE_STIFFNESS : journeyPull(from, to, PAGE_STIFFNESS, layout);
      };
      const within = route.get() === INSIDE;
      const from = within
        ? Math.max(0, Math.min(insideEnd(pageCount.get()), insideRaw.get()))
        : Math.max(0, Math.min(layout.last, raw.get()));
      const to = within
        ? insideSettle(from, projected, moved, pageCount.get())
        : journeySettle(from, projected, moved, layout);
      // A gentle pull takes over from a throw at its own pace, not the throw's.
      const most = PULL_PEAK * Math.sqrt(firmFor(from, to)) * Math.abs(to - from);
      surface.set(within ? INSIDE : PAGE);
      target.set(to);
      speed.set(Math.sign(thrown) * Math.min(Math.abs(thrown), most));
      mode.set(THROWN);
    };
    return Gesture.Pan()
      .activeOffsetY([-6, 6])
      .failOffsetX([-14, 14])
      .onBegin(() => {
        mode.set(DRAG);
        speed.set(0);
        route.set(UNDECIDED);
      })
      .onUpdate((event) => {
        if (route.get() === UNDECIDED) {
          const onward = event.translationY < 0;
          if (insideRaw.get() > 0 && writing.get()) {
            skips.set(skips.get() + 1);
            route.set(HELD);
            return;
          }
          if (insideRaw.get() > 0 || (onward && isOnGate(raw.get(), layout))) {
            route.set(INSIDE);
            dragFrom.set(insideRaw.get());
          } else {
            route.set(PAGE);
            dragFrom.set(raw.get());
            limit.set(gateAhead(raw.get(), layout));
          }
        }
        const moved = dragFrom.get() - event.translationY / step;
        if (route.get() === INSIDE) insideRaw.set(Math.max(0, moved));
        else if (route.get() === PAGE) raw.set(Math.min(limit.get(), moved));
      })
      .onEnd((event) => {
        if (route.get() === HELD || route.get() === UNDECIDED) return;
        letGo(-event.velocityY / step);
      })
      .onFinalize(() => {
        if (mode.get() !== DRAG) return;
        // A touch that never scrolled, or only finished the writing: on to where it was going.
        if (route.get() === HELD || route.get() === UNDECIDED) {
          route.set(insideRaw.get() > 0 ? INSIDE : PAGE);
        }
        letGo(0);
      });
  }, [dragFrom, insideRaw, layout, limit, mode, pageCount, raw, route, skips, speed, step, surface, target, writing]);

  const goTo = useCallback(
    (to: number) => {
      surface.set(PAGE);
      speed.set(0);
      target.set(Math.min(layout.last, Math.max(0, to)));
      mode.set(THROWN);
    },
    [layout, mode, speed, surface, target],
  );

  const open = useCallback(() => {
    surface.set(INSIDE);
    speed.set(0);
    target.set(ZOOM_SCROLL);
    mode.set(THROWN);
  }, [mode, speed, surface, target]);

  /** Out by itself: its blocks clear first, then the zoom plays out, the page moved to `to` while it's hidden. */
  const close = useCallback(
    (to?: number) => {
      const playOut = () => {
        "worklet";
        if (to !== undefined) {
          raw.set(to);
          position.set(to);
        }
        insideRaw.set(Math.min(insideRaw.get(), ZOOM_SCROLL));
        surface.set(INSIDE);
        speed.set(0);
        target.set(0);
        mode.set(THROWN);
      };
      mode.set(REST);
      clearing.set(
        withTiming(1, { duration: CLEAR_MS }, (finished) => {
          "worklet";
          if (finished) playOut();
        }),
      );
    },
    [clearing, insideRaw, mode, position, raw, speed, surface, target],
  );

  const [near, setNear] = useState(() => Math.round(journeyAt(start, layout).shown));
  useAnimatedReaction(
    () => Math.round(journeyAt(position.get(), layout).shown),
    (now, before) => {
      if (before !== null && now !== before) runOnJS(setNear)(now);
    },
  );
  const [isInside, setIsInside] = useState(false);
  useAnimatedReaction(
    () => inside.get() > 0,
    (now, before) => {
      if (now === before) return;
      if (!now) {
        clearing.set(0);
        writing.set(false);
        pageCount.set(1);
      }
      runOnJS(setIsInside)(now);
    },
  );

  return { position, inside, clearing, writing, skips, pageCount, drawIn, pan, goTo, open, close, near, isInside };
}
