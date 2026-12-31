import { renderApp, screen, fireEvent } from "@tests/helpers/render";
import { hasHeaderEntrance } from "@tests/helpers/header-entrance";

import { aPlan } from "@tests/factories/api-plans";
import { serveProgress } from "@tests/factories/api-progress";
import { servePlans } from "@tests/mocks/plans-api";
import type { ApiPlanDetail } from "@/core/api/contracts";

// Welcome stays mounted under every other screen, and its intro story would
// keep ticking through the fake timers these flows advance. Reduce Motion
// holds it still, as it does for people who turn it on.
// Where Progress's parts sit on the screen: measured by the phone, so said here.
jest.mock("@/ui/measure-on-screen", () => ({
  measureOnScreen: (_view: unknown, told: (place: object) => void) =>
    told({ x: 0, y: 0, width: 390, height: 22 }),
}));

jest.mock("@/core/accessibility/use-reduce-motion", () => ({
  useReduceMotion: () => true,
  useReduceMotionSetting: () => true,
}));

// Reflection answers live on the device only; the Daily Study reads them there.
jest.mock("@/core/storage/reflection-answers", () =>
  jest.requireActual<object>("@tests/mocks/reflection-answers"),
);

/** Under way: six days, day 1 done, day 2 today. */
const ACTIVE = aPlan({
  seed: 1,
  title: "Today I Choose to Be a Blessing",
  lengthDays: 6,
  completedDays: 1,
});
/** Three days, none done, made without Quick Checks. */
const NO_QUIZ = aPlan({
  seed: 2,
  title: "Still Praying",
  completedDays: 0,
  quickCheckEnabled: false,
});
/** One day, not done, with its Quick Check. */
const TEMPTATION = aPlan({
  seed: 3,
  title: "Overcome Temptation",
  lengthDays: 1,
  completedDays: 0,
});

/**
 * Proves the route tree actually wires together end to end — not just that
 * each screen renders in isolation (every screen already has its own test
 * for that), but that pressing a real button on one screen lands on the
 * next real screen, repeatedly, through a full flow.
 *
 * Every scenario starts at `/` — a returning reader, already onboarded, so
 * the app opens on Home — and navigates in-app via real button presses
 * rather than `renderRouter`'s `initialUrl` option: `initialUrl` is treated
 * as an inbound deep link and passes through
 * `src/app/+native-intent.tsx` -> `validateDeepLink`, whose allowlist is
 * deliberately just `/` and `/index` (see
 * `src/core/security/deep-links/validate-deep-link.ts`) — a security
 * decision about what can be reached from *outside* the app, left
 * untouched here. In-app `router.push()` navigation is not gated by it.
 */
async function openApp(plans: readonly ApiPlanDetail[] = [ACTIVE, NO_QUIZ, TEMPTATION]) {
  servePlans(plans);
  serveProgress();
  const view = await renderApp();
  await screen.findByTestId("home-tab-screen");
  return view;
}

/** Opens a plan's overview from the Plans tab: from its shelf, or the lead if it's that. */
async function openFromPlans(plan: ApiPlanDetail) {
  await fireEvent.press(screen.getByTestId("tab-plans"));
  await screen.findByTestId("plans-lead-open");
  await fireEvent.press(
    screen.queryByTestId(`plans-shelf-${plan.id}`) ?? screen.getByTestId("plans-lead-open"),
  );
  await screen.findByTestId("plan-overview-day-title");
}

/** Read, Scripture, two Reflect questions, then Pray — and Finish. */
async function studyTheDay() {
  await screen.findByTestId("study-read-body");
  for (const next of ["scripture", "reflect", "reflect", "pray"]) {
    await fireEvent.press(screen.getByTestId("study-nav-next-button"));
    await screen.findByTestId(`study-${next}-body`);
  }
  await fireEvent.press(screen.getByTestId("study-nav-next-button"));
}

/**
 * The long walks run on fake timers, through the whole route tree — seconds
 * alone, and about three times as long in a full run with coverage.
 */
const LONG_FLOW_TIMEOUT_MS = 60_000;

describe("navigation", () => {
  it(
    "opens Plan Detail from Home's plan card within Home's own stack; its back returns to Home",
    async () => {
      const view = await openApp();

      // Pushed onto Home's stack (not the Plans tab's), so iOS's zoom
      // transition can run from the card.
      await fireEvent.press(await screen.findByTestId("home-tab-active-plan"));
      expect(view.getPathname()).toBe(`/home/${ACTIVE.id}`);
      expect(await screen.findByTestId("plan-overview-day-title")).toBeOnTheScreen();

      // Back to where it was opened from, as iOS's Back does.
      await fireEvent.press(screen.getByTestId("plan-overview-back-button"));
      expect(view.getPathname()).toBe("/home");
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "walks Plan Overview -> Read -> Scripture -> Reflect -> Pray -> Day Complete, and Done! back to the overview",
    async () => {
      const view = await openApp();
      await openFromPlans(NO_QUIZ);

      await fireEvent.press(screen.getByTestId("plan-overview-step-read"));
      await studyTheDay();

      expect(await screen.findByTestId("day-complete-screen")).toBeVisible();
      expect(view.getPathname()).toBe(`/study/${NO_QUIZ.id}/day-complete`);

      await fireEvent.press(await screen.findByTestId("day-complete-done-button"));
      expect(view.getPathname()).toBe(`/plans/${NO_QUIZ.id}`);
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "opens a day's Quick Check on Finish, and its last answer lands straight on Day Complete",
    async () => {
      const view = await openApp();
      await openFromPlans(TEMPTATION);
      await fireEvent.press(screen.getByTestId("plan-overview-step-read"));
      await studyTheDay();

      // Finish opens the Quick Check, not Day Complete.
      expect(await screen.findByTestId("quick-check-intro")).toBeVisible();
      expect(view.getPathname()).toBe(`/study/${TEMPTATION.id}/quick-check`);
      expect(screen.queryByTestId("day-complete-screen")).toBeNull();
      await fireEvent.press(screen.getByTestId("quick-check-start-button"));

      // Right, wrong, right — all in place; the route never changes. A tap is the answer.
      await fireEvent.press(await screen.findByTestId("quick-check-choice-a"));
      expect(await screen.findByText("That's the one")).toBeVisible();
      await fireEvent.press(screen.getByTestId("quick-check-next-button"));
      await screen.findByText("Question 2?");
      await fireEvent.press(screen.getByTestId("quick-check-choice-b"));
      expect(await screen.findByText("Not quite")).toBeVisible();
      await fireEvent.press(screen.getByTestId("quick-check-next-button"));
      await screen.findByText("Question 3?");
      await fireEvent.press(screen.getByTestId("quick-check-choice-a"));
      await screen.findByTestId("quick-check-feedback");
      await fireEvent.press(screen.getByTestId("quick-check-finish-button"));

      // Scored and the day completed in one movement: its results never show on the way.
      expect(await screen.findByTestId("day-complete-screen")).toBeVisible();
      expect(view.getPathname()).toBe(`/study/${TEMPTATION.id}/day-complete`);
      expect(screen.queryByTestId("quick-check-results")).toBeNull();
      expect(await screen.findByText("2 correct · 1 missed")).toBeOnTheScreen();
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "sets the tabs as Home, Plans, Progress, then Settings — Fun hidden for now",
    async () => {
      await openApp();

      expect(
        screen
          .getAllByTestId(/^tab-(home|plans|fun|progress|settings)$/)
          .map((tab) => String(tab.props.testID)),
      ).toEqual(["tab-home", "tab-plans", "tab-progress", "tab-settings"]);
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "carries no account icon in a tab's header, now Settings is a tab",
    async () => {
      await openApp();

      expect(screen.queryByTestId("home-tab-account-button")).toBeNull();
      await fireEvent.press(screen.getByTestId("tab-plans"));
      expect(screen.queryByTestId("plans-account-button")).toBeNull();
      await fireEvent.press(screen.getByTestId("tab-progress"));
      expect(screen.queryByTestId("progress-account-button")).toBeNull();
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "opens the featured plan's story over Progress from Your story, never leaving Progress",
    async () => {
      const view = await openApp();

      await fireEvent.press(screen.getByTestId("tab-progress"));
      // Your story is drawn over the planet once its room under it is laid out.
      await fireEvent(await screen.findByTestId("progress-plan-explore-foot"), "layout", {
        nativeEvent: { layout: { width: 390, height: 22 } },
      });
      await fireEvent.press(await screen.findByTestId("progress-plan-explore"));
      expect(await screen.findByTestId("what-you-covered")).toBeOnTheScreen();
      expect(view.getPathname()).toBe("/progress");

      await fireEvent.press(await screen.findByTestId("film-close-button"));
      expect(view.getPathname()).toBe("/progress");
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "round-trips a Settings subpage back to Settings, from its tab",
    async () => {
      const view = await openApp();

      await fireEvent.press(screen.getByTestId("tab-settings"));
      expect(view.getPathname()).toBe("/settings");

      await fireEvent.press(await screen.findByTestId("settings-daily-reminder-row"));
      expect(view.getPathname()).toBe("/settings/daily-reminder");

      await fireEvent.press(await screen.findByTestId("daily-reminder-back-button"));
      expect(view.getPathname()).toBe("/settings");
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "opens a privacy topic from Privacy policy, from Settings, and comes back",
    async () => {
      const view = await openApp();

      await fireEvent.press(screen.getByTestId("tab-settings"));
      await fireEvent.press(await screen.findByTestId("settings-privacy-policy-row"));
      expect(view.getPathname()).toBe("/settings/privacy-policy");

      await fireEvent.press(await screen.findByTestId("privacy-policy-details-keep"));
      expect(view.getPathname()).toBe("/settings/privacy/keep");
      expect(await screen.findByTestId("privacy-topic-quote")).toBeVisible();

      await fireEvent.press(screen.getByTestId("privacy-topic-back-button"));
      expect(view.getPathname()).toBe("/settings/privacy-policy");
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  describe("header icons arriving", () => {
    it(
      "animates Plan Detail's header buttons as it's pushed",
      async () => {
        await openApp();

        await fireEvent.press(await screen.findByTestId("home-tab-active-plan"));
        await screen.findByTestId("plan-overview-back-button");

        expect(hasHeaderEntrance("plan-overview-back-button")).toBe(true);
      },
      LONG_FLOW_TIMEOUT_MS,
    );
  });
});
