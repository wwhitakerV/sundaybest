import type { InscriptionTexts, SculptureProgress, SculptureStep } from "@/entities/sculpture";

/** One stage of a sculpture's growth: a step done on a day. */
export type GalleryStage = { day: number; step: SculptureStep };

/** The optional steps switched on in the gallery. */
export type GalleryExtras = { reflect: boolean; quickCheck: boolean };

/** A dozen fixed plans to compare, the same every time the gallery opens. */
export const GALLERY_PLANS: readonly string[] = Array.from(
  { length: 12 },
  (_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
);

const NAMES: Record<SculptureStep, string> = {
  read: "Devotion",
  scripture: "Scripture",
  pray: "Pray",
  reflect: "Reflect",
  quickCheck: "Quick Check",
};

/** Every stage of a plan's growth, day by day: its required steps, then the optional ones switched on. */
export function galleryStages(lengthDays: number, extras: GalleryExtras): GalleryStage[] {
  const steps: SculptureStep[] = [
    "read",
    "scripture",
    "pray",
    ...(extras.reflect ? (["reflect"] as const) : []),
    ...(extras.quickCheck ? (["quickCheck"] as const) : []),
  ];
  return Array.from({ length: lengthDays }, (_, index) =>
    steps.map((step) => ({ day: index + 1, step })),
  ).flat();
}

/** The steps done by stage `upTo` (0, none; past the last, all), by day. */
export function galleryProgress(stages: readonly GalleryStage[], upTo: number): SculptureProgress {
  const progress: Record<number, SculptureStep[]> = {};
  for (const { day, step } of stages.slice(0, Math.max(0, upTo))) {
    progress[day] = [...(progress[day] ?? []), step];
  }
  return progress;
}

/** What stage `at` grew: "Day 2 · Scripture" — or, at 0, "Bare plaster". */
export function stageLabel(stages: readonly GalleryStage[], at: number): string {
  const stage = stages[at - 1];
  return stage ? `Day ${stage.day} · ${NAMES[stage.step]}` : "Bare plaster";
}

/** A week of made-up study words for the gallery's inscriptions: what a plan on Acts 1–2 might give. */
const SAMPLE_DAYS = [
  {
    scripture: ["Acts 1:4–8", "Luke 24:49"],
    pray: "Father, teach us to wait on you. Quiet our hurry, and fill us with the power you have promised, that we may be your witnesses.",
    reflect: ["Where am I running ahead of God instead of waiting on him?"],
  },
  {
    scripture: ["Acts 1:12–14", "Psalm 27:14"],
    pray: "Lord, gather us together in prayer. Make us of one mind, devoted and patient, as your first disciples were in the upper room.",
    reflect: ["Who could I pray with this week, and what would we ask for?"],
  },
  {
    scripture: ["Acts 2:1–4", "Joel 2:28–29"],
    pray: "Spirit of God, come as you came at Pentecost. Set our hearts alight, and give us words to speak of your mighty works.",
    reflect: ["What would change if I believed the Spirit was really with me today?"],
  },
  {
    scripture: ["Acts 2:14–21", "Isaiah 44:3"],
    pray: "Lord Jesus, give us courage like Peter's. Let us stand up and speak of you plainly, without fear of those who listen.",
    reflect: ["When did I last keep quiet about Jesus because I was afraid?"],
  },
  {
    scripture: ["Acts 2:22–36", "Psalm 16:8–11"],
    pray: "Risen Christ, you were not abandoned to the grave. Fill us with gladness in your presence, and make known to us the path of life.",
    reflect: ["What do I fear that the resurrection answers?"],
  },
  {
    scripture: ["Acts 2:37–41", "Ezekiel 36:26"],
    pray: "Merciful God, cut us to the heart where we need it. Turn us back to you, and give us new hearts that long to obey.",
    reflect: ["What is one thing I need to turn from, and one I need to turn toward?"],
  },
  {
    scripture: ["Acts 2:42–47", "Hebrews 10:24–25"],
    pray: "Father, make our church a family. Teach us to share, to break bread together, and to praise you with glad and sincere hearts.",
    reflect: ["How could I give more of myself to the people I worship with?"],
  },
];

/** Every day's words for a gallery plan `lengthDays` long, the sample week's in turn. */
export function galleryTexts(lengthDays: number): InscriptionTexts {
  return Object.fromEntries(
    Array.from({ length: lengthDays }, (_, index) => [
      index + 1,
      SAMPLE_DAYS[index % SAMPLE_DAYS.length] ?? {},
    ]),
  );
}
