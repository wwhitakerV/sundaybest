/**
 * The only file other layers may import from: this entity's public contract.
 * Deep imports such as `@/entities/rise/ui/Thing` are blocked by lint.
 */
export { QuestionLine } from "./ui/QuestionLine";
export { RiseBoard } from "./ui/RiseBoard";
export { RiseSky } from "./ui/RiseSky";
export { riseTimeAt } from "./logic/rise-balloons";
export { ghostStroke } from "./logic/rise-ghost";
export { timeMark } from "./logic/rise-pen";
export { RiseMark } from "./ui/RiseMark";
export { RiseFingertip } from "./ui/RiseFingertip";
export { RiseStillBoard } from "./ui/RiseStillBoard";
export { RiseDrifter } from "./ui/RiseDrifter";
export { useRiseDrifter } from "./ui/use-rise-drifter";
export { useSavedCount } from "./ui/use-saved-count";
export { useRiseAutoplay } from "./ui/use-rise-autoplay";
export { useRisePoster } from "./ui/use-rise-poster";
export { POSTER, type PosterFormat } from "./ui/draw-poster";
export {
  formatSpare,
  formatRiseDay,
  riseDayNumber,
  riseQuestions,
  type RiseQuestion,
} from "./logic/rise-day";
export { RISE_PRACTICE, RISE_PRACTICE_PACE } from "./logic/rise-demo";
export { beginStroke, endStroke, moveStroke } from "./logic/rise-paint";
export { type RiseGame } from "./logic/rise-rules";
export { surgeStep } from "./logic/rise-surge";
export {
  makeRiseRun,
  questionSpareMs,
  readRiseRun,
  runPace,
  scoreOf,
  spareMs,
  verdictOf,
  type RiseRun,
  type RiseVerdict,
} from "./logic/rise-run";
export { riseKeyArt } from "./logic/rise-key-art";
export { isPracticeDone } from "./logic/rise-practice";
export { parseRiseParams, riseHref, type RiseIntro } from "./routes";
export { newRiseGame, riseStage, type RisePairSpec } from "./logic/rise-setup";
export { activePair, advanceRise, keptMs, replayRise, startRise } from "./logic/rise-step";
