import { useMemo, useState } from "react";
import { useRouter } from "expo-router";

import {
  SCULPTURE_MARKS,
  crackTurn,
  shellCracked,
  shellOpened,
  grownParts,
  inscription,
  inscriptionAxis,
  sculptureRecipe,
  type SculptureRecipe,
} from "@/entities/sculpture";
import { RELIEF_DEPTH, TEXT_DEPTH } from "../components/PlanObject";
import {
  GALLERY_PLANS,
  galleryProgress,
  galleryStages,
  galleryTexts,
  stageLabel,
  type GalleryExtras,
} from "../logic/sculpture-gallery";

/** How much of its room a finished plan's words fill, in the gallery to start (%): the inscription's own, half. */
const TEXT_FILL = 50;
/** Sculptures are drawn under this version in the gallery: the newest. */
const VERSION = 1;
/** Plan lengths to pick between. */
export const GALLERY_LENGTHS = ["1", "2", "3", "4", "5", "6", "7"] as const;

/** A made-up plan id, never one of the dozen: for a sculpture never seen before. */
function randomPlanId(): string {
  const hex = () =>
    Math.floor(Math.random() * 0x10000)
      .toString(16)
      .padStart(4, "0");
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-8${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

function recipeOf(planId: string, lengthDays: number, marks: number): SculptureRecipe {
  return sculptureRecipe({ planId, lengthDays, version: VERSION, marks });
}

/**
 * The sculpture gallery (development builds only, from the wordmark's menu):
 * a plan's sculpture grown stage by stage — Devotion, Scripture, Pray, and
 * Reflect and Quick Check when switched on, day by day — to tune how its
 * formations and inscription look (on sample words, `galleryTexts`); a dozen
 * fixed plans, or a random one; how deep each reads; its
 * growth replayed; and a contact sheet of the dozen, finished.
 */
export function useSculptureGallery() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [random, setRandom] = useState<string | null>(null);
  const [lengthDays, setLengthDays] = useState(7);
  const [extras, setExtras] = useState<GalleryExtras>({ reflect: true, quickCheck: true });
  const [picked, setPicked] = useState(0);
  const [depth, setDepth] = useState(RELIEF_DEPTH);
  // The totals a finished plan reveals over its days: its marks, and how much of its room its words fill (%).
  const [marks, setMarks] = useState(SCULPTURE_MARKS);
  const [textFill, setTextFill] = useState(TEXT_FILL);
  const [textDepth, setTextDepth] = useState(TEXT_DEPTH);
  const [growKey, setGrowKey] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [simpleCross, setSimpleCross] = useState(false);
  // Why the sculpture can't draw, if it can't: shown under it, so a blank planet says why.
  const [trouble, setTrouble] = useState<string | null>(null);

  const planId = random ?? GALLERY_PLANS[index] ?? GALLERY_PLANS[0] ?? "";
  const recipe = useMemo(() => recipeOf(planId, lengthDays, marks), [planId, lengthDays, marks]);
  const fill = textFill / 100;
  const stages = useMemo(() => galleryStages(lengthDays, extras), [lengthDays, extras]);
  const stage = Math.min(picked, stages.length);
  const parts = useMemo(
    () => grownParts(recipe, galleryProgress(stages, stage)),
    [recipe, stages, stage],
  );
  // What was there a stage before: the newest stage grows out of it.
  const grownFrom = useMemo(
    () => (stage > 0 ? grownParts(recipe, galleryProgress(stages, stage - 1)) : undefined),
    [recipe, stages, stage],
  );
  const texts = useMemo(() => galleryTexts(lengthDays), [lengthDays]);
  const inscribed = useMemo(
    () => inscription({ lengthDays, texts, progress: galleryProgress(stages, stage), fill }),
    [lengthDays, texts, stages, stage, fill],
  );
  const inscribedFrom = useMemo(
    () =>
      stage > 0
        ? inscription({ lengthDays, texts, progress: galleryProgress(stages, stage - 1), fill })
        : undefined,
    [lengthDays, texts, stages, stage, fill],
  );
  const finished = useMemo(
    () =>
      sheet
        ? GALLERY_PLANS.map((id) => {
            const made = recipeOf(id, lengthDays, marks);
            const progress = galleryProgress(stages, stages.length);
            return {
              id,
              parts: grownParts(made, progress),
              inscription: inscription({ lengthDays, texts, progress, fill }),
              bandAxis: inscriptionAxis(id, VERSION),
              crackTurn: crackTurn(id, VERSION),
            };
          })
        : [],
    [sheet, lengthDays, stages, texts, marks, fill],
  );

  const step = (by: number) => {
    setRandom(null);
    setIndex((current) => (current + by + GALLERY_PLANS.length) % GALLERY_PLANS.length);
  };

  return {
    back: () => router.back(),
    planLabel: random ? `Random · ${planId.slice(0, 8)}` : `Plan ${index + 1} of 12`,
    planId,
    version: VERSION,
    lengthDays: String(lengthDays) as (typeof GALLERY_LENGTHS)[number],
    pickLength: (length: string) => setLengthDays(Number(length)),
    extras,
    toggleReflect: (on: boolean) => setExtras((current) => ({ ...current, reflect: on })),
    toggleQuickCheck: (on: boolean) => setExtras((current) => ({ ...current, quickCheck: on })),
    stage,
    stageCount: stages.length,
    stageLabel: stageLabel(stages, stage),
    pickStage: setPicked,
    lit: stages.length > 0 ? stage / stages.length : 0,
    parts,
    grownFrom,
    depth,
    pickDepth: setDepth,
    marks,
    pickMarks: setMarks,
    textFill,
    pickTextFill: setTextFill,
    inscription: inscribed,
    bandAxis: inscriptionAxis(planId, VERSION),
    // The shell cracks from the first step, and breaks apart across the last day; the newest stage's
    // cracks open from the one before.
    cracked: stages.length > 0 ? shellCracked(stage / stages.length, lengthDays) : 0,
    crackedFrom:
      stages.length > 0 && stage > 0
        ? shellCracked((stage - 1) / stages.length, lengthDays)
        : undefined,
    crackTurn: crackTurn(planId, VERSION),
    // It breaks open only when the plan's last step is done: from closed, the stage before.
    opened: stages.length > 0 ? shellOpened(stage / stages.length) : 0,
    openedFrom:
      stages.length > 0 && stage > 0 ? shellOpened((stage - 1) / stages.length) : undefined,
    inscribedFrom,
    textDepth,
    pickTextDepth: setTextDepth,
    growKey,
    replay: () => setGrowKey((current) => current + 1),
    previous: () => step(-1),
    next: () => step(1),
    surprise: () => setRandom(randomPlanId()),
    sheet,
    toggleSheet: setSheet,
    trouble,
    onTrouble: setTrouble,
    crossStyle: simpleCross ? ("latin" as const) : ("ornate" as const),
    simpleCross,
    toggleSimpleCross: setSimpleCross,
    finished,
  };
}

export type SculptureGalleryView = ReturnType<typeof useSculptureGallery>;
