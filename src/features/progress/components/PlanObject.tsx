import { Canvas, Picture, Skia } from "@shopify/react-native-skia";
import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useMemo } from "react";
import { runOnJS, useDerivedValue, useSharedValue } from "react-native-reanimated";

import { useReduceMotionSetting } from "@/core/accessibility/use-reduce-motion";
import { logger } from "@/core/monitoring/logger";
import { SCULPTURE_MARKS } from "@/entities/sculpture";
import { motion, useTheme } from "@/theme";
import CRACK_MAP from "../../../../assets/images/progress/crack-map.png";
import PLANET_MAP from "../../../../assets/images/progress/planet-map.jpg";
import { useBurst } from "../hooks/use-burst";
import { useFreedPictures } from "../hooks/use-freed-pictures";
import { useCrossArt } from "../hooks/use-cross-art";
import { useOpenEntrance } from "../hooks/use-open-entrance";
import { useOpenShell } from "../hooks/use-open-shell";
import { usePlanetBase } from "../hooks/use-planet-base";
import { usePlanetClock } from "../hooks/use-planet-clock";
import { useSharedImage } from "../hooks/use-shared-image";
import { useMist } from "../hooks/use-mist";
import { useSculptureInscription } from "../hooks/use-sculpture-inscription";
import { useSculptureRelief } from "../hooks/use-sculpture-relief";
import { reliefStrength } from "../logic/relief-strength";
import { litShown } from "../logic/lit-shown";
import { openEntrance } from "../logic/open-entrance";
import { planetSpin } from "../logic/planet-spin";
import { drawPlanet } from "./draw-planet";
import { roomFor } from "./planet-canvas-room";
import type { PlanObjectProps } from "./plan-object-props";
import { PLANET_EFFECT, PLANET_EFFECT_ERROR } from "./planet-effect";
import { drawEntering } from "./draw-entering";
import { recordFrame } from "./record-frame";

/** How deep its formations read, as built (tuned in the sculpture gallery). */
export const RELIEF_DEPTH = 10;
/** A plan's cracks as baked, and its bands round the ball's own axis, when it gives neither. */
const [UNTURNED, UPRIGHT] = [{ around: 0, mirror: 1, flip: 1 } as const, { x: 0, y: 1, z: 0 }];
/** How deep its inscription's letters are cut (tuned in the sculpture gallery). */
export const TEXT_DEPTH = 4;

/** Says, once, that a frame couldn't be drawn and why: so a blank planet is never a mystery. */
function reportFrameFailure(message: string) {
  logger.warn("The plan object couldn't draw a frame", { message });
}

/**
 * SundayBest's plan object: a white plaster planet (`drawPlanet`), turning
 * very slowly on its upright axis as a globe does (`motion.planObject`), lit
 * from the upper left, sitting on the page in its own soft shadow — a fine
 * red light travelling clockwise round its edge from the top as the plan's
 * done (`lit`), its glow breathing. Its sculpture grows into its surface as
 * the plan's done (`parts`), its light reaching on with it, and its
 * inscription's words are cut in round it (`inscription`), turning the other
 * way. Its own map never changes: only what's carved on it, and its light.
 * Still under Reduce Motion, and off screen, picking up where it stopped; on
 * a finish page (`finale`), quickened as its change is made. Already open
 * when shown, it comes in once it's all ready (`useOpenEntrance`).
 */
export function PlanObject({
  lit,
  litFrom,
  size,
  whiteness,
  parts,
  grownFrom,
  reliefDepth = RELIEF_DEPTH,
  growKey = 0,
  inscription,
  inscribedFrom,
  textDepth = TEXT_DEPTH,
  bandAxis = UPRIGHT,
  cracked = 0,
  crackedFrom,
  crackTurn = UNTURNED,
  opened = 0,
  openedFrom,
  crossStyle = "ornate",
  spread = 1,
  marks = SCULPTURE_MARKS,
  small = false,
  paused = false,
  held = false,
  finale,
  onTrouble,
  speed,
  smoke,
  testID = "plan-object",
}: PlanObjectProps) {
  const { colors } = useTheme();
  const report = useCallback(
    (message: string) => {
      reportFrameFailure(message);
      onTrouble?.(message);
    },
    [onTrouble],
  );
  const map = useSharedImage("planet-map", PLANET_MAP, true, (error) =>
    report(`The planet's map didn't load: ${error.message}`),
  );
  const reduceMotion = useReduceMotionSetting(); // null until known: nothing moves before then
  const changeStill = held ? null : reduceMotion; // held, its change waits as for motion
  const focused = useIsFocused();
  const relief = useSculptureRelief({
    parts,
    grownFrom,
    small,
    still: changeStill,
    growKey,
    strength: reliefStrength(marks),
  });
  const text = useSculptureInscription({ bands: inscription, inscribedFrom, small });
  // The cross's art: loaded once, by the first planet that draws it (Progress, at launch).
  const cross = useCrossArt(crossStyle === "ornate");
  const crossArt = crossStyle === "ornate" ? cross.image : null;
  const ornate = opened > 0 && crossStyle === "ornate";
  const mist = useMist(crackTurn.around, Skia.Color(colors.accent));
  const cracks = useSharedImage("crack-map", CRACK_MAP, false, (error) =>
    report(`The crack map didn't load: ${error.message}`),
  );

  const base = usePlanetBase({
    map,
    relief,
    text,
    cracks,
    mist,
    whiteness,
    reliefDepth,
    textDepth,
    bandAxis,
    crackTurn,
    cracked,
    crackedFrom,
    opened,
    openedFrom,
    crossStyle,
    crossArt,
    spread,
    size,
  });
  const grow = finale?.grow ?? relief?.grow;
  const burstStill = finale?.burst === false ? null : changeStill;
  const burst = useBurst({ opened, openedFrom, still: burstStill, replay: growKey });
  const reported = useSharedValue(false);
  useEffect(() => {
    if (!PLANET_EFFECT)
      report(`Its shader didn't compile: ${PLANET_EFFECT_ERROR ?? "no reason given"}`);
  }, [report]);
  // Broken open, it stops turning where it broke (`brokeAt`) and its pieces hover — as images,
  // so a planet left open on screen costs next to nothing a frame.
  const moving = focused && reduceMotion === false && !small && !paused;
  const elapsed = usePlanetClock(moving, finale?.speed ?? speed);
  const shell = useOpenShell({
    opened,
    openedFrom,
    elapsed,
    burst: burst.progress,
    look: base,
    size,
    small,
  });
  const look = useMemo(
    () =>
      base && {
        ...base,
        brokeAt: shell.brokeAt,
        restsAt: shell.restsAt,
        pushes: shell.pushes,
        sprites: shell.sprites,
      },
    [base, shell.brokeAt, shell.restsAt, shell.pushes, shell.sprites],
  );
  // Already open when shown (drawn large), it's there once its look is ready — its pieces drawn
  // live until their images come — or, if that never comes, a moment later anyway; but never
  // without its cross, unless the cross couldn't be loaded at all (said where it's loaded).
  const onLate = useCallback(() => report("It came in before its look was ready"), [report]);
  const entrance = useOpenEntrance({
    open: opened >= 1 && opened <= (openedFrom ?? opened) && !small,
    ready: look !== null,
    known: reduceMotion !== null,
    held: ornate && crossArt === null && !cross.failed,
    onLate,
    // Told apart as its shell is (`useOpenShell`): by the way its cracks turn.
    waitFor: `${crackTurn.around}|${crackTurn.mirror}|${crackTurn.flip}`,
  });
  const enterStill = reduceMotion === true;

  const { breatheMs, driftMs } = motion.planObject;
  const room = roomFor(size, spread, smoke !== undefined);
  const picture = useDerivedValue(() =>
    recordFrame(size + room * 2, (canvas, bin) => {
      if (!look || size <= 0) return;
      const [t, tau, g] = [elapsed.get(), Math.PI * 2, grow ? grow.get() : 1];
      const centre = { cx: room + size / 2, cy: room + size / 2 };
      try {
        drawEntering(canvas, centre, openEntrance(entrance.get(), enterStill), bin, () =>
          drawPlanet(canvas, room, room, size, litShown(lit, litFrom, g), look, {
            bin,
            spin: planetSpin(t),
            breath: 0.5 - 0.5 * Math.cos((tau * t) / breatheMs),
            drift: 0.5 - 0.5 * Math.cos((tau * t) / driftMs),
            grow: g,
            burst: burst.progress.get(),
            now: t,
            cross: { rise: burst.crossRise.get(), fade: burst.crossFade.get() },
            ...(smoke && { smoke: smoke.get() }),
          }),
        );
      } catch (error) {
        // Never thrown on the UI thread: a frame that can't be drawn is left empty — and said, once.
        if (!reported.get()) {
          reported.set(true);
          runOnJS(report)(`A frame couldn't be drawn: ${String(error)}`);
        }
      }
    }),
  );
  useFreedPictures(picture);

  return (
    <Canvas
      testID={testID}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size + room * 2, height: size + room * 2, margin: -room }}
    >
      <Picture picture={picture} />
    </Canvas>
  );
}
