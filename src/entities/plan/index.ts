/**
 * The only file other layers may import from: this entity's public contract.
 * Deep imports such as `@/entities/plan/ui/Thing` are blocked by lint.
 */
export { getHeroPalette } from "./logic/hero-palette";
export { getPlanEndsLine } from "./logic/plan-ends-line";
export { formatDay, formatDayOfTotal, formatPlanLength } from "./logic/plan-wording";
export { describePlanHero } from "./logic/plan-hero";
export {
  STUDY_TRANSLATION_HREF,
  NEW_PLAN_HREF,
  dayCompleteHref,
  OPEN_FINISH_PARAM,
  opensAtItsFinish,
  studyOpensAtItsFinish,
  parsePlanParams,
  parseStudyParams,
  planOverviewHref,
  planCompleteHref,
  planPageHref,
  quickCheckHref,
  quickCheckReviewHref,
  reflectionHref,
  wordBookHref,
  parseWordBookParams,
  parseReflectionParams,
  studyHref,
  type PlanPage,
} from "./routes";
export { HeroContent, type HeroPlan } from "./ui/HeroContent";
export { DayMarks } from "./ui/DayMarks";
export { PlanIssue } from "./ui/PlanIssue";
export { FEATURE_ARTWORK_RADIUS, PlanFeature, type FeaturePart } from "./ui/PlanFeature";
export { HERO_BOTTOM_SPACE } from "./ui/hero-layout";
