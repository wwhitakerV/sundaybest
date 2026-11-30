import { router } from "expo-router";

import { act, fireEvent, renderApp, screen } from "@tests/helpers/render";
import { OVERVIEW_SCREEN } from "@/app/(tabs)/plans/_layout";
import { opensAtItsFinish, studyOpensAtItsFinish } from "@/entities/plan";

import { aPlan } from "@tests/factories/api-plans";
import { serveProgress } from "@tests/factories/api-progress";
import { servePlans } from "@tests/mocks/plans-api";

// Welcome stays mounted under every other screen, and its intro story would
// keep ticking through the fake timers these flows advance. Reduce Motion
// holds it still, as it does for people who turn it on.
jest.mock("@/core/accessibility/use-reduce-motion", () => ({
  useReduceMotion: () => true,
  useReduceMotionSetting: () => true,
}));

/** Under way, with what About this plan says of it — the sheet its pages are opened from. */
const PLAN = aPlan({
  seed: 1,
  title: "Today I Choose to Be a Blessing",
  completedDays: 1,
  about: {
    overview: ["Choosing God is a daily act."],
    scripturesReferenced: [],
    keyTakeaways: ["Grace comes before obedience."],
  },
});

/** A returning reader: the app opens on Home. */
async function openApp() {
  servePlans([PLAN]);
  serveProgress();
  const view = await renderApp();
  await screen.findByTestId("home-tab-screen");
  return view;
}

/** The plan's overview, from the Plans tab, where it leads My studies. */
async function openPlanFromPlans() {
  await fireEvent.press(screen.getByTestId("tab-plans"));
  await fireEvent.press(await screen.findByTestId("plans-lead-open"));
  await screen.findByTestId("plan-overview-day-title");
}

/** One of the plan's pages, from About this plan's foot. */
async function pickFromAbout(item: "reminder" | "howMade") {
  await fireEvent.press(screen.getByTestId("plan-overview-sermon-thumb"));
  await fireEvent.press(await screen.findByTestId(`plan-overview-action-${item}`));
}

type RouteState = { name: string; params?: object; state?: unknown };
/** A navigator state's routes, read as untrusted: the router's state is plain data. */
function routesOf(state: unknown): RouteState[] {
  if (typeof state !== "object" || state === null || !("routes" in state)) return [];
  return Array.isArray(state.routes) ? (state.routes as RouteState[]) : [];
}

/** A finished plan opened from Plans' Done shelf: the app's top stack, Plan complete over it. */
async function openFinishedFromPlans() {
  const finished = aPlan({ seed: 7, status: "completed", lengthDays: 2 });
  servePlans([PLAN, finished]);
  serveProgress();
  const view = await renderApp();
  await screen.findByTestId("home-tab-screen");
  await fireEvent.press(screen.getByTestId("tab-plans"));
  await fireEvent.press(await screen.findByText("Done"));
  await fireEvent.press(await screen.findByTestId(`plans-shelf-${finished.id}`));
  await screen.findByTestId("plan-complete-screen");
  return routesOf(routesOf(view.getRouterState())[0]?.state);
}

/** The long walks run on fake timers, through the whole route tree. */
const LONG_FLOW_TIMEOUT_MS = 60_000;

describe("the tabs, built ahead", () => {
  it(
    "builds Plans, Progress and Settings behind Home at launch, so none is built on its first tap",
    async () => {
      await openApp();
      const hidden = { includeHiddenElements: true };

      expect(await screen.findByTestId("plans-screen", hidden)).toBeOnTheScreen();
      expect(await screen.findByTestId("progress-screen", hidden)).toBeOnTheScreen();
      expect(await screen.findByTestId("settings-screen", hidden)).toBeOnTheScreen();
    },
    LONG_FLOW_TIMEOUT_MS,
  );
});

describe("a finished plan, opened from Plans", () => {
  it(
    "rises Plan complete over the plan's overview, so its close lands on the overview",
    async () => {
      const finished = aPlan({
        seed: 7,
        title: "Finished Well",
        status: "completed",
        lengthDays: 2,
      });
      servePlans([PLAN, finished]);
      serveProgress();
      const view = await renderApp();
      await screen.findByTestId("home-tab-screen");
      await fireEvent.press(screen.getByTestId("tab-plans"));
      await fireEvent.press(await screen.findByText("Done"));
      await fireEvent.press(await screen.findByTestId(`plans-shelf-${finished.id}`));

      expect(await screen.findByTestId("plan-complete-screen")).toBeOnTheScreen();
      await fireEvent.press(await screen.findByTestId("plan-complete-close-button"));

      expect(view.getPathname()).toBe(`/plans/${finished.id}`);
      expect(await screen.findByTestId("plan-overview-day-title")).toBeVisible();
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "slips the overview in on the screen its Plans layout keeps unanimated",
    async () => {
      const shown = await openFinishedFromPlans();
      const tabs = routesOf(shown.find((route) => route.name === "(tabs)")?.state);
      const overview = routesOf(tabs.find((route) => route.name === "plans")?.state).at(-1);

      expect(overview?.name).toBe(OVERVIEW_SCREEN);
      expect(opensAtItsFinish(overview?.params)).toBe(true);
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "asks for Plan complete to fade in rather than slide up",
    async () => {
      const shown = await openFinishedFromPlans();
      const study = shown.find((route) => route.name === "study");

      expect(studyOpensAtItsFinish(study)).toBe(true);
    },
    LONG_FLOW_TIMEOUT_MS,
  );
});

describe("moving between tabs, as iOS does", () => {
  it(
    "opens Daily reminder over the plan, in Plans, and Back returns to the plan — Settings keeps its own first page",
    async () => {
      const view = await openApp();
      await openPlanFromPlans();

      await pickFromAbout("reminder");
      expect(view.getPathname()).toBe("/plans/daily-reminder");
      expect(await screen.findByTestId("daily-reminder-screen")).toBeVisible();

      await fireEvent.press(screen.getByTestId("daily-reminder-back-button"));
      expect(view.getPathname()).toBe(`/plans/${PLAN.id}`);

      // Back on Plans (the plan's page puts its days where the tab bar was), Settings opens on its own.
      await fireEvent.press(screen.getByTestId("plan-overview-back-button"));
      await fireEvent.press(screen.getByTestId("tab-settings"));
      expect(view.getPathname()).toBe("/settings");
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "keeps How plans are made, Privacy policy and its pages in the plan's tab, Back stepping through them to the plan",
    async () => {
      const view = await openApp();
      await openPlanFromPlans();

      await pickFromAbout("howMade");
      expect(view.getPathname()).toBe("/plans/how-plans-are-made");

      await fireEvent.press(await screen.findByTestId("how-plans-are-made-privacy-privacy"));
      expect(view.getPathname()).toBe("/plans/privacy-policy");

      await fireEvent.press(await screen.findByTestId("privacy-policy-details-controls"));
      expect(view.getPathname()).toBe("/plans/privacy/controls");

      await fireEvent.press(await screen.findByTestId("privacy-topic-section-0-actions-text-size"));
      expect(view.getPathname()).toBe("/plans/text-size");

      await fireEvent.press(screen.getByTestId("text-size-back-button"));
      expect(view.getPathname()).toBe("/plans/privacy/controls");
      await fireEvent.press(screen.getByTestId("privacy-topic-back-button"));
      expect(view.getPathname()).toBe("/plans/privacy-policy");
      await fireEvent.press(screen.getByTestId("privacy-policy-back-button"));
      expect(view.getPathname()).toBe("/plans/how-plans-are-made");
      await fireEvent.press(screen.getByTestId("how-plans-are-made-back-button"));
      expect(view.getPathname()).toBe(`/plans/${PLAN.id}`);
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "opens Bible translation from the Study's Scripture pill inside the Study, and Back returns to the passage",
    async () => {
      const view = await openApp();
      await openPlanFromPlans();
      await fireEvent.press(screen.getByTestId("plan-overview-step-read"));
      await screen.findByTestId("study-read-body");
      await fireEvent.press(screen.getByTestId("study-nav-next-button"));
      await screen.findByTestId("study-scripture-body");
      const study = view.getPathname();

      await fireEvent.press(screen.getByRole("button", { name: /^Bible translation:/ }));
      expect(view.getPathname()).toBe("/study/bible-translation");
      expect(await screen.findByTestId("bible-translation-screen")).toBeVisible();

      await fireEvent.press(screen.getByTestId("bible-translation-back-button"));
      expect(view.getPathname()).toBe(study);
      expect(await screen.findByTestId("study-scripture-body")).toBeVisible();
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "returns a tab to its first page when it's tapped again",
    async () => {
      const view = await openApp();
      // A page pushed in Settings, its tab bar still up (a plan's page puts its days there instead).
      await fireEvent.press(screen.getByTestId("tab-settings"));
      await fireEvent.press(await screen.findByTestId("settings-daily-reminder-row"));
      await screen.findByTestId("daily-reminder-screen");

      await fireEvent.press(screen.getByTestId("tab-settings"));
      await act(async () => {
        await jest.runOnlyPendingTimersAsync();
      });
      expect(view.getPathname()).toBe("/settings");
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "never strands a tab without its first page: tapped again, it goes home even if a link left it without one",
    async () => {
      const view = await openApp();

      // A link from another tab that forgets to put Settings' first page underneath.
      await act(() => router.push("/(tabs)/settings/daily-reminder"));
      await screen.findByTestId("daily-reminder-screen");

      await fireEvent.press(screen.getByTestId("tab-settings"));
      await act(async () => {
        await jest.runOnlyPendingTimersAsync();
      });
      expect(view.getPathname()).toBe("/settings");
      expect(await screen.findByTestId("settings-daily-reminder-row")).toBeVisible();
    },
    LONG_FLOW_TIMEOUT_MS,
  );
});

describe("opening a plan over a full-screen page, as iOS does", () => {
  it(
    "opens a plan found in Plans' search on top of the results: its pages over it, Back stepping back to the search",
    async () => {
      const view = await openApp();
      await fireEvent.press(screen.getByTestId("tab-plans"));
      await act(() => router.push("/plan-search"));
      await screen.findByTestId("plan-search-screen");

      await act(() =>
        router.push({ pathname: "/plan-search/[planId]", params: { planId: PLAN.id } }),
      );
      await screen.findByTestId("plan-overview-day-title");
      expect(view.getPathname()).toBe(`/plan-search/${PLAN.id}`);

      await pickFromAbout("reminder");
      expect(view.getPathname()).toBe("/plan-search/daily-reminder");
      expect(await screen.findByTestId("daily-reminder-screen")).toBeVisible();

      await fireEvent.press(screen.getByTestId("daily-reminder-back-button"));
      expect(view.getPathname()).toBe(`/plan-search/${PLAN.id}`);

      await act(() => router.back());
      expect(view.getPathname()).toBe("/plan-search");
    },
    LONG_FLOW_TIMEOUT_MS,
  );

  it(
    "opens a week's plan on top of Weeks: its pages over it, Back stepping back to Weeks",
    async () => {
      const view = await openApp();
      await fireEvent.press(screen.getByTestId("tab-progress"));
      await act(() => router.push("/weeks"));
      await act(() => router.push({ pathname: "/plan/[planId]", params: { planId: PLAN.id } }));
      await screen.findByTestId("plan-overview-day-title");
      expect(view.getPathname()).toBe(`/plan/${PLAN.id}`);

      await pickFromAbout("howMade");
      expect(view.getPathname()).toBe("/how-plans-are-made");

      await fireEvent.press(await screen.findByTestId("how-plans-are-made-privacy-privacy"));
      expect(view.getPathname()).toBe("/privacy-policy");

      await act(() => router.back());
      await act(() => router.back());
      expect(view.getPathname()).toBe(`/plan/${PLAN.id}`);

      await act(() => router.back());
      expect(view.getPathname()).toBe("/weeks");
    },
    LONG_FLOW_TIMEOUT_MS,
  );
});
