import { useCallback, useEffect, useMemo, useState } from "react";
import { PixelRatio } from "react-native";
import { runOnJS, useAnimatedReaction, type SharedValue } from "react-native-reanimated";

import { motion } from "@/theme";
import type { PlanetLook } from "../components/draw-planet";
import type { PieceSprite } from "../components/draw-hovering";
import { makePieceSprites } from "../components/make-piece-sprites";
import { SURFACE } from "../components/planet-light";
import { crossPushes } from "../logic/cross-view";
import { keptImages } from "../logic/kept-images";
import { planetSpin, STILL_SPIN } from "../logic/planet-spin";
import { openedScale } from "../logic/plate-layout";
import { retireLater } from "./retire-later";
import { spriteKey } from "./sprite-key";

const NONE: readonly number[] = [];
/** Plans' resting images kept: the one shown and a couple paged past, so paging back makes none. */
const KEPT = 3;

type Broke = { pose: string; spin: number; ms: number };
type KeptSprites = { sprites: PieceSprite[]; dispose: () => void };

export type OpenShell = {
  /** How far the planet had turned when its shell broke (radians): where it stays; null while it holds. */
  brokeAt: number | null;
  /** When its pieces come to rest, on the planet's clock (ms): where their hover eases in from. */
  restsAt: number | null;
  /** How far each piece in the cross's way is pushed aside (`crossPushes`). */
  pushes: readonly number[];
  /** Each piece at rest as an image, to hover (`makePieceSprites`); null while it holds. */
  sprites: readonly PieceSprite[] | null;
};

/**
 * A planet's broken shell: once it's `opened`, how far the planet had turned
 * (read once from its clock, `elapsed`, as its `burst` begins, which stops
 * turning it — and for a
 * plan broken before while on screen, as it broke then), its pieces pushed
 * aside so the cross shows, and — for a planet drawn large — each piece drawn
 * into an image to hover, a frame after it's drawn (never in a render, which
 * would hold its page back), so they're ready before the pieces land. A plan already open when it's shown (not breaking: `opened`
 * not past `openedFrom`, or another plan's shell open before it — only a
 * closed one breaks) is at rest from its first frame — where it broke,
 * if it broke on screen, else at the still angle — so nothing in it moves. A few plans' images are kept, so paging back makes none; one
 * let go of is retired, never freed mid-frame.
 */
export function useOpenShell(input: {
  opened: number;
  openedFrom: number | undefined;
  elapsed: SharedValue<number>;
  burst: SharedValue<number>;
  look: PlanetLook | null;
  size: number;
  small: boolean;
}): OpenShell {
  const { opened, openedFrom, elapsed, burst, look, size, small } = input;
  const breaking = opened > (openedFrom ?? opened);
  const around = look?.crackAround ?? 0;
  const mirror = look?.crackMirror ?? 1;
  const flip = look?.crackFlip ?? 1;
  const [poses] = useState(() => new Map<string, number>());
  const [kept] = useState(() => keptImages<KeptSprites>(KEPT, retireLater));
  useEffect(() => () => kept.clear(), [kept]);
  const [broke, setBroke] = useState<Broke | null>(null);
  const onBreak = useCallback(
    (pose: string | null, ms: number, now: boolean) => {
      if (pose === null) return setBroke(null);
      const spin = poses.get(pose) ?? (now ? planetSpin(ms) : STILL_SPIN);
      if (now) poses.set(pose, spin);
      setBroke({ pose, spin, ms });
    },
    [poses],
  );
  // Read off the planet's clock, on its own thread, the moment it breaks — as its burst begins,
  // however long it was held before — and again for another plan's planet; let go of when it
  // holds again.
  const pose = opened > 0 ? `${around}|${mirror}|${flip}` : null;
  useAnimatedReaction(
    () => (breaking && burst.get() <= 0 ? null : pose),
    (now, before) => {
      // Only a closed shell breaks: another plan's open one, shown, is a switch.
      if (now !== before) runOnJS(onBreak)(now, elapsed.get(), breaking && before === null);
    },
    [pose, onBreak, breaking, burst],
  );
  const current = broke !== null && broke.pose === pose ? broke : null;
  // One already open needs nothing off the clock, so it's known as it's shown, not a frame on.
  const switched = pose !== null && broke !== null && broke.pose !== pose;
  const settled = pose !== null && (!breaking || switched) ? (poses.get(pose) ?? STILL_SPIN) : null;
  const brokeAt = settled ?? current?.spin ?? null;
  const pushes = useMemo(
    () => (brokeAt === null ? NONE : crossPushes({ around, mirror, flip }, brokeAt, SURFACE.tilt)),
    [brokeAt, around, mirror, flip],
  );

  // What its resting images would be made of, and the key they're kept under.
  const wanted = useMemo(() => {
    if (brokeAt === null || look === null || opened < 1 || small) return null;
    const r = (size / 2) * openedScale(1);
    const density = PixelRatio.get();
    const resting = { ...look, pushes };
    const make = (): KeptSprites | null => {
      const images = makePieceSprites(resting, brokeAt, r, density);
      return images && { sprites: images, dispose: () => images.forEach((s) => s.image.dispose()) };
    };
    return { key: spriteKey(resting, brokeAt, r, density), make };
  }, [brokeAt, look, opened, small, size, pushes]);
  // Made a frame after it's first drawn, never in a render: making them holds the JS thread,
  // and the page they're on would wait for it before it could arrive.
  const [made, setMade] = useState(0);
  useEffect(() => {
    if (wanted === null) return;
    const frame = requestAnimationFrame(() => {
      kept.get(wanted.key, wanted.make);
      setMade((count) => count + 1);
    });
    return () => cancelAnimationFrame(frame);
  }, [kept, wanted]);
  // Kept already (paged back to), they're there from its first frame.
  const sprites = useMemo(
    () => (wanted === null ? null : (kept.get(wanted.key, () => null)?.sprites ?? null)),
    // `made` isn't read: it changes when a frame has made what was wanted, so it's read again.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `made` is the signal to read again
    [kept, wanted, made],
  );
  const restsAt = current === null ? null : current.ms + motion.planObject.burstMs;
  return { brokeAt, restsAt, pushes, sprites };
}
