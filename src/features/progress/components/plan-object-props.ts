import type { SharedValue } from "react-native-reanimated";

import type { SculpturePart } from "@/entities/sculpture";
import type { Vector } from "../logic/band-frame";
import type { CrossStyle } from "./draw-cross";
import type { MistSmoke } from "../logic/mist-smoke";

/**
 * A finish page's change, made as it says: how far (`grow`, 0–1), how fast it
 * turns (`speed`), and whether its shell may burst yet (`burst`).
 */
export type PlanetFinale = {
  grow: SharedValue<number>;
  speed: SharedValue<number>;
  burst: boolean;
};

/** What the plan object (`PlanObject`) is drawn from. */
export type PlanObjectProps = {
  /** How much of its edge is lit red (0–1). */
  lit: number;
  /** How much was lit before: the light reaches on from there with the newest formations. */
  litFrom?: number;
  /** Its diameter. */
  size: number;
  /** How white it reads (0 its soft grey … 1 neutral white): every level of its surface follows. */
  whiteness: number;
  /** Its sculpture's formations grown so far; none, the bare plaster. */
  parts?: readonly SculpturePart[];
  /** What was grown before: the newest formations rise out of it, once. */
  grownFrom?: readonly SculpturePart[];
  /** How deep the formations read (`RELIEF_DEPTH`). */
  reliefDepth?: number;
  /** Changed, the newest formations grow again from `grownFrom` (the gallery's replay). */
  growKey?: number;
  /** Its inscription so far: bands of lines (`inscription`); none, no words yet. */
  inscription?: readonly (readonly string[])[];
  /** Its inscription before the newest step's words: they come in with its formations. */
  inscribedFrom?: readonly (readonly string[])[];
  /** How deep its letters are cut (`TEXT_DEPTH`). */
  textDepth?: number;
  /** The axis its inscription's bands ring, its plan's own (`inscriptionAxis`). */
  bandAxis?: Vector;
  /** How far its shell has cracked open (0–1): none, whole. */
  cracked?: number;
  /** How far it had cracked before the newest step: the newest cracks open from there, with its formations. */
  crackedFrom?: number;
  /** How far its shell has broken open (0–1, `shellOpened`): closed, whole open. */
  opened?: number;
  /** How far it had broken open before the newest step: it opens further from there, with its formations. */
  openedFrom?: number;
  /** How many marks its plan carries, finished (`SCULPTURE_MARKS` when not given): more, and each is drawn lower. */
  marks?: number;
  /** Which cross stands at the heart once it's broken open: the drawn, ornate one, or a simple Latin cross. */
  crossStyle?: CrossStyle;
  /** How much further across than up and down its broken shell spreads, where the page has room (`spreadFor`; 1 when not given). */
  spread?: number;
  /** How its plan's cracks are turned (`crackTurn`). */
  crackTurn?: { around: number; mirror: number; flip: number };
  /** Told, once, why it can't draw — its shader, a frame, an image — so a blank planet is never a mystery. */
  onTrouble?: (message: string) => void;
  /** Small and still — a contact sheet's — so its relief is made at a fraction of the detail. */
  small?: boolean;
  /** Out of view: its turn stops where it is, and picks up from there. */
  paused?: boolean;
  /** Its change waits, unplayed, until let go: a finish page's planet, still rising in. */
  held?: boolean;
  /**
   * A finish page's say over its change: how far its new markings are made
   * (0–1) in place of its own growth, how many times its own speed it turns,
   * and when its shell may burst (after its markings, on Plan complete).
   */
  finale?: PlanetFinale;
  /** How many times its own speed it turns, outside a finish page (Progress's spin as its film opens). */
  speed?: SharedValue<number>;
  /** Its mist come alive, moving like smoke (Progress's finished plan as its film opens). */
  smoke?: SharedValue<MistSmoke>;
  testID?: string;
};
