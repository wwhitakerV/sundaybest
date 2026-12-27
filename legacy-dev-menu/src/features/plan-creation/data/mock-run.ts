import { useSyncExternalStore } from "react";

import type { PlanGenerationStatus } from "@/types/domain";
import type { Build } from "../logic/generation-bar";

/**
 * Development builds only: a made-up plan build, run from the developer menu
 * ("Generator: …"), so the generation bar and its sheet can be watched through
 * every stage without the server. It stands in for the server's builds while
 * it runs; nothing is sent anywhere.
 */

/** The mock build's id: never a server's. */
export const MOCK_BUILD_ID = "mock-build";

/** Each stage, when it starts (ms into the run), and how far along it starts and ends. */
const STAGES: { status: PlanGenerationStatus; at: number; from: number; to: number }[] = [
  { status: "preparing", at: 0, from: 2, to: 5 },
  { status: "processingSermon", at: 2000, from: 5, to: 25 },
  { status: "findingScripture", at: 6000, from: 25, to: 40 },
  { status: "writingDays", at: 9000, from: 40, to: 80 },
  { status: "buildingQuiz", at: 15000, from: 80, to: 96 },
];
/** When it's done, and — a failing run — when it fails, partway through writing the days. */
const DONE_AT = 18000;
const FAIL_AT = 12000;
/** How often its progress moves on. */
const TICK_MS = 250;

type Run = { startedAt: number; fails: boolean };

let run: Run | null = null;
let shown: Build | null = null;
let ticker: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

/** The mock build at `elapsed` ms into a run. */
function buildAt(elapsed: number, fails: boolean): Build {
  const base = {
    id: MOCK_BUILD_ID,
    planId: MOCK_BUILD_ID,
    title: "Let Yourself Go",
    lengthDays: 7,
    quickCheck: true,
  };
  if (fails && elapsed >= FAIL_AT) {
    return {
      ...base,
      status: "failed",
      progress: 60,
      error: { code: "network", message: "The connection dropped." },
    };
  }
  if (elapsed >= DONE_AT) return { ...base, status: "completed", progress: 100, error: null };
  const index = STAGES.findLastIndex((stage) => elapsed >= stage.at);
  const stage = STAGES[Math.max(0, index)]!;
  const end = STAGES[index + 1]?.at ?? DONE_AT;
  const through = Math.min(1, (elapsed - stage.at) / (end - stage.at));
  return {
    ...base,
    status: stage.status,
    progress: Math.round(stage.from + (stage.to - stage.from) * through),
    error: null,
  };
}

function publish() {
  shown = run ? buildAt(Date.now() - run.startedAt, run.fails) : null;
  if (shown && (shown.status === "completed" || shown.status === "failed") && ticker) {
    clearInterval(ticker);
    ticker = null;
  }
  for (const listener of listeners) listener();
}

/** Starts a mock run from the top — one that finishes, or one that fails partway. */
export function startMockRun(fails = false) {
  run = { startedAt: Date.now(), fails };
  if (ticker) clearInterval(ticker);
  ticker = setInterval(publish, TICK_MS);
  publish();
}

/** Ends the mock run: the bar goes back to the server's builds. */
export function endMockRun() {
  run = null;
  if (ticker) clearInterval(ticker);
  ticker = null;
  publish();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The mock build as it stands, while one runs — else none. */
export function useMockBuild(): Build | null {
  return useSyncExternalStore(subscribe, () => shown);
}
