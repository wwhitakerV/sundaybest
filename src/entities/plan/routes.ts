import { z } from "zod";

import { BIBLE_BOOKS } from "@/entities/scripture";

/**
 * Route objects for the plans slice, built in one place instead of by hand at
 * every call site. Pure: they only describe a destination — navigating is
 * the caller's job. Literal pathnames keep them assignable to Expo Router's
 * typed `Href` without importing the router here.
 */

type DayParam = number | string;
export type StudyRouteStep = "read" | "scripture" | "reflect" | "pray";

export function planOverviewHref(planId: string) {
  return { pathname: "/(tabs)/plans/[planId]", params: { planId } } as const;
}

export function studyHref(planId: string, day: DayParam, step?: StudyRouteStep) {
  return {
    pathname: "/study/[planId]",
    params: { planId, day: String(day), ...(step ? { step } : {}) },
  } as const;
}

export function dayCompleteHref(planId: string, day: DayParam) {
  return {
    pathname: "/study/[planId]/day-complete",
    params: { planId, day: String(day) },
  } as const;
}

export function quickCheckHref(planId: string, day: DayParam) {
  return {
    pathname: "/study/[planId]/quick-check",
    params: { planId, day: String(day) },
  } as const;
}

/**
 * A day's Quick Check reviewed, from the Quick Check list: in Progress — or,
 * the list opened over Plan complete, in the plan's study, so Back returns there.
 */
export function quickCheckReviewHref(planId: string, day: DayParam, inStudy: boolean) {
  return {
    pathname: inStudy ? "/study/[planId]/quick-check-review" : "/progress/quick-check-review",
    params: { planId, day: String(day) },
  } as const;
}

/**
 * One reflection, from Your words: in Progress — or, Your words opened over
 * Plan complete, in that plan's study, so Back returns there.
 */
export function reflectionHref(id: string, studyPlanId: string | null) {
  return studyPlanId === null
    ? ({ pathname: "/progress/reflection", params: { id } } as const)
    : ({ pathname: "/study/[planId]/reflection", params: { planId: studyPlanId, id } } as const);
}

/**
 * A book's passages, from The Word: in Progress — or, The Word opened over
 * Plan complete, in that plan's study, so Back returns there.
 */
export function wordBookHref(book: string, studyPlanId: string | null) {
  return studyPlanId === null
    ? ({ pathname: "/progress/word-book", params: { book } } as const)
    : ({ pathname: "/study/[planId]/word-book", params: { planId: studyPlanId, book } } as const);
}

export function planCompleteHref(planId: string) {
  return {
    pathname: "/study/[planId]/plan-complete",
    params: { planId },
  } as const;
}

/** A finished plan's own pages, opened over Plan complete in its study: Back returns there. */
export type PlanPage = "word" | "words" | "recall";

export function planPageHref(planId: string, page: PlanPage) {
  return { pathname: `/study/[planId]/${page}`, params: { planId } } as const;
}

/** Bible translation, inside the Study: changed mid-study, Back returns to the passage. */
export const STUDY_TRANSLATION_HREF = "/study/bible-translation";

export const HOME_HREF = "/(tabs)/home";
export const NEW_PLAN_HREF = "/(plan-creation)/paste-sermon";

const planParamsSchema = z.object({ planId: z.string().min(1).max(64) });

const studyParamsSchema = planParamsSchema.extend({
  day: z.string().regex(/^[1-9]\d{0,2}$/),
  step: z.enum(["read", "scripture", "reflect", "pray"]).optional(),
});

/**
 * A finished plan's overview, asked to open its finish (Plan complete) over
 * itself the moment it's arrived: so Plan complete always rises over a page
 * already there, and closing it lands on the overview. Opened from outside
 * the plan's tab in one movement, the overview arrives without its push.
 */
export const OPEN_FINISH_PARAM = { finish: "1" } as const;

const finishParamsSchema = z.object({ finish: z.literal(OPEN_FINISH_PARAM.finish) });

/** Whether an overview's route asks it to open its plan's finish on arrival. */
export function opensAtItsFinish(params: unknown): boolean {
  return finishParamsSchema.safeParse(params).success;
}

const studyRouteSchema = z.union([
  z.object({
    state: z.object({ routes: z.tuple([z.object({ params: z.unknown() })]).rest(z.unknown()) }),
  }),
  z.object({ params: z.object({ params: z.unknown() }) }),
]);

/**
 * Whether the study's route — the app's top stack's, which only knows where
 * it's going — was opened at a finished plan's finish: the ask is on its first
 * page (`OPEN_FINISH_PARAM`), or in the params handed down to it before its
 * own stack is made. So it can fade in, as a finish arrives, instead of
 * sliding up.
 */
export function studyOpensAtItsFinish(route: unknown): boolean {
  const parsed = studyRouteSchema.safeParse(route);
  if (!parsed.success) return false;
  const first =
    "state" in parsed.data ? parsed.data.state.routes[0].params : parsed.data.params.params;
  return opensAtItsFinish(first);
}

export function parsePlanParams(params: unknown): { planId: string } | null {
  const parsed = planParamsSchema.safeParse(params);
  return parsed.success ? { planId: parsed.data.planId } : null;
}

export function parseStudyParams(
  params: unknown,
): { planId: string; dayNumber: number; step?: StudyRouteStep } | null {
  const parsed = studyParamsSchema.safeParse(params);
  if (!parsed.success) return null;
  return {
    planId: parsed.data.planId,
    dayNumber: Number(parsed.data.day),
    ...(parsed.data.step ? { step: parsed.data.step } : {}),
  };
}

const reflectionParamsSchema = z.object({ id: z.string().min(1).max(64) });

/** The reflection a page was opened on — or null, if it wasn't given one. */
export function parseReflectionParams(params: unknown): { id: string } | null {
  const parsed = reflectionParamsSchema.safeParse(params);
  return parsed.success ? { id: parsed.data.id } : null;
}

const BOOK_NAMES = new Set(BIBLE_BOOKS.map((book) => book.name));
const wordBookParamsSchema = z.object({
  book: z.string().refine((book) => BOOK_NAMES.has(book)),
});

/** The book a page was opened on — a book of the Bible, or null. */
export function parseWordBookParams(params: unknown): { book: string } | null {
  const parsed = wordBookParamsSchema.safeParse(params);
  return parsed.success ? { book: parsed.data.book } : null;
}
