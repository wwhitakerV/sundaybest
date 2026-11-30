import { render, screen, fireEvent, waitFor } from "@tests/helpers/render";
import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { aPlan } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import { holdRequests } from "@tests/mocks/hold-requests";
import { selectionFeedback } from "@/core/haptics/haptics";
import { quickCheckHref, studyHref } from "@/entities/plan";
import { PlanOverviewScreen } from "@/features/plans/screens/PlanOverviewScreen";

jest.mock("@/core/haptics/haptics", () => ({
  tapFeedback: jest.fn(),
  selectionFeedback: jest.fn(),
  successFeedback: jest.fn(),
  warningFeedback: jest.fn(),
  errorFeedback: jest.fn(),
}));

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useLocalSearchParams: jest.fn<{ planId: string; finish?: string }, []>(),
  // The screen's shown — so the tab bar and status bar may follow it.
  useIsFocused: jest.fn(() => true),
}));

const mockPush = jest.fn<void, [ExpoRouter.Href]>();
const mockReplace = jest.fn<void, [ExpoRouter.Href]>();
const mockBack = jest.fn<void, []>();
const mockSetParams = jest.fn<void, [Record<string, unknown>]>();

/**
 * Under way: six days from Thu 1 Oct, day 1 done, day 2 today with Read and
 * Scripture done, days 3–6 locked. Its sermon's colours are known.
 */
const ACTIVE = aPlan({
  seed: 1,
  title: "Today I Choose to Be a Blessing",
  church: "VOUS Church",
  lengthDays: 6,
  completedDays: 1,
  currentDayStatus: "inProgress",
  currentDaySteps: ["read", "scripture"],
  thumbnailColors: ["#3d403f", "#1f5a6e", "#1c1d20"],
  about: {
    overview: ["Choosing God is a daily act."],
    scripturesReferenced: [],
    keyTakeaways: ["Grace comes before obedience."],
  },
});
/** Ready and not started: three days, day 1 open, no Quick Checks, its still on the web. */
const READY = aPlan({
  seed: 2,
  title: "Still Praying",
  status: "ready",
  lengthDays: 3,
  quickCheckEnabled: false,
  thumbnailUrl: "https://images.example.com/still-praying.jpg",
});

/** Plan Overview for this plan, once it has arrived. */
async function openOverview(plan: typeof ACTIVE = ACTIVE, plans = [ACTIVE, READY]) {
  const seen = servePlans(plans);
  jest.mocked(useLocalSearchParams).mockReturnValue({ planId: plan.id });
  await render(<PlanOverviewScreen />);
  await screen.findByTestId("plan-overview-day-title", undefined, { timeout: 10000 });
  // The dock draws its days once its row knows its width, as on the phone: the row holds the pill.
  const row = screen.getByTestId("plan-overview-day-indicator").parent;
  if (!row) throw new Error("the dock's pill should sit in its row");
  await fireEvent(row, "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 52 } },
  });
  return seen;
}

beforeEach(() => {
  mockPush.mockClear();
  mockReplace.mockClear();
  mockBack.mockClear();
  mockSetParams.mockClear();
  jest.mocked(useRouter).mockReturnValue({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
    setParams: mockSetParams,
  } as unknown as ReturnType<typeof useRouter>);
});

describe("PlanOverviewScreen", () => {
  it("is addressable as plan-overview-screen", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-screen")).toBeVisible();
  });

  it("shows the plan's shape, and the way back, while it's on its way", async () => {
    servePlans([ACTIVE]);
    holdRequests();
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: ACTIVE.id });
    await render(<PlanOverviewScreen />);

    expect(screen.getByTestId("plan-overview-content-pending")).toBeOnTheScreen();
    expect(screen.getByTestId("plan-overview-back-button-loading")).toBeOnTheScreen();
  });

  it("says so, with the way back, for a plan it can't load", async () => {
    servePlans([ACTIVE]);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ planId: "00000000-0000-4000-8000-00000000dead" });
    await render(<PlanOverviewScreen />);

    expect(
      await screen.findByRole("header", { name: "Couldn't load this plan" }, { timeout: 10000 }),
    ).toBeVisible();
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("opens on the day it's on, named as today in its header", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview")).toHaveTextContent(/Day 2 · Today/);
    expect(screen.getByTestId("plan-overview-day-title")).toHaveTextContent(/Day 2 reading/);
  });

  it("has every step in view, the Quick Check last among them", async () => {
    await openOverview();

    for (const step of ["read", "scripture", "reflect", "pray", "quickCheck"]) {
      expect(screen.getByTestId(`plan-overview-step-${step}`)).toBeOnTheScreen();
    }
  });

  it("ticks the steps of the day that are done, and marks the one waiting", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-step-read")).toHaveAccessibleName(/^Devotion, done/);
    // The track is drawn for the eye; VoiceOver hears "done" in the stage's name.
    expect(
      screen.getByTestId("plan-overview-step-read-done", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("plan-overview-step-reflect")).toHaveAccessibleName(/^Reflect, next/);
  });

  it("holds today's Quick Check until the day's study is done, opening only its launch", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-step-quickCheck")).toHaveAccessibleName(
      /^Quick Check, starts after Pray/,
    );
    await fireEvent.press(screen.getByTestId("plan-overview-step-quickCheck"));
    expect(mockPush).toHaveBeenCalledWith(quickCheckHref(ACTIVE.id, 2));
  });

  it("opens any open step from its row", async () => {
    await openOverview();

    await fireEvent.press(screen.getByTestId("plan-overview-step-scripture"));

    expect(mockPush).toHaveBeenCalledWith(studyHref(ACTIVE.id, 2, "scripture"));
  });

  it("leaves the Quick Check out of a plan that doesn't have them", async () => {
    await openOverview(READY);

    expect(screen.queryByTestId("plan-overview-step-quickCheck")).toBeNull();
  });

  it("keeps all seven days in the dock, the ones past the plan inert", async () => {
    await openOverview(READY);

    expect(screen.getByTestId("plan-overview-day-3")).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-overview-day-4")).toBeNull();
  });

  it("tells VoiceOver each day in the dock and where it stands", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-day-1")).toHaveAccessibleName(/^Day 1 of 6, done/);
    expect(screen.getByTestId("plan-overview-day-2")).toHaveAccessibleName(/^Day 2 of 6, today/);
    expect(screen.getByTestId("plan-overview-day-4")).toHaveAccessibleName(/^Day 4 of 6, locked/);
  });

  it("opened under its finish, pushes nothing and keeps the ask while Plan complete covers it", async () => {
    const finished = aPlan({ seed: 9, status: "completed", lengthDays: 3 });
    servePlans([finished]);
    jest.mocked(useIsFocused).mockReturnValue(false);
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: finished.id, finish: "1" });
    await render(<PlanOverviewScreen />);
    await screen.findByTestId("plan-overview-day-title", undefined, { timeout: 10000 });

    expect(mockPush).not.toHaveBeenCalled();
    expect(mockSetParams).not.toHaveBeenCalled();
    jest.mocked(useIsFocused).mockReturnValue(true);
  });

  it("drops the ask once it's shown, so its Back animates as usual", async () => {
    const finished = aPlan({ seed: 9, status: "completed", lengthDays: 3 });
    servePlans([finished]);
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: finished.id, finish: "1" });
    await render(<PlanOverviewScreen />);

    await waitFor(() => expect(mockSetParams).toHaveBeenCalledWith({ finish: undefined }));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("opens nothing over itself when not asked", async () => {
    await openOverview();

    expect(mockPush).not.toHaveBeenCalled();
  });

  it("opens a finished plan on its first day", async () => {
    const finished = aPlan({ seed: 9, status: "completed", lengthDays: 3 });
    await openOverview(finished, [finished]);

    expect(screen.getByTestId("plan-overview-day-title")).toHaveTextContent(/Day 1 reading/);
  });

  it("shows another day when its pill's tapped, with a selection haptic", async () => {
    await openOverview();

    await fireEvent.press(screen.getByTestId("plan-overview-day-1"));

    expect(screen.getByTestId("plan-overview")).toHaveTextContent(/Day 1 · Done/);
    expect(screen.getByTestId("plan-overview-day-meta")).toHaveTextContent(/FINISHED/);
    expect(selectionFeedback).toHaveBeenCalledTimes(1);
  });

  it("shows a locked day locked, and won't open its steps", async () => {
    await openOverview();

    await fireEvent.press(screen.getByTestId("plan-overview-day-4"));

    expect(screen.getByTestId("plan-overview")).toHaveTextContent(/Day 4 · Locked/);
    expect(screen.getByTestId("plan-overview-step-read")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("plan-overview-step-read"));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("opens a finished day's Quick Check from its row", async () => {
    await openOverview();

    await fireEvent.press(screen.getByTestId("plan-overview-day-1"));
    await fireEvent.press(screen.getByTestId("plan-overview-step-quickCheck"));

    expect(mockPush).toHaveBeenCalledWith(quickCheckHref(ACTIVE.id, 1));
  });

  it("starts a plan that hasn't been started as its first step is opened", async () => {
    const seen = await openOverview(READY);

    await fireEvent.press(screen.getByTestId("plan-overview-step-read"));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith(studyHref(READY.id, 1, "read")));
    expect(seen).toContainEqual(
      expect.objectContaining({ method: "POST", path: `/v1/plans/${READY.id}/start` }),
    );
  });

  it("goes back to the page it was opened from when the back action is pressed", async () => {
    await openOverview();

    await fireEvent.press(screen.getByTestId("plan-overview-back-button"));

    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});

describe("PlanOverviewScreen's About this plan", () => {
  it("is closed until the sermon's artwork is pressed", async () => {
    await openOverview();

    expect(screen.queryByTestId("plan-overview-about-sheet")).toBeNull();
  });

  it("opens from the sermon's artwork in the header", async () => {
    await openOverview();

    await fireEvent.press(screen.getByTestId("plan-overview-sermon-thumb"));

    expect(screen.getByTestId("plan-overview-about-sheet")).toBeOnTheScreen();
  });

  it("keeps the sermon at its top: its title and the channel that posted it", async () => {
    await openOverview();

    await fireEvent.press(screen.getByTestId("plan-overview-sermon-thumb"));

    expect(screen.getByTestId("plan-overview-title")).toHaveTextContent(
      "Today I Choose to Be a Blessing",
    );
    expect(screen.getByTestId("plan-overview-channel")).toHaveTextContent("VOUS Church");
  });

  it("offers sharing the plan under the sermon", async () => {
    await openOverview();

    await fireEvent.press(screen.getByTestId("plan-overview-sermon-thumb"));

    expect(screen.getByRole("button", { name: "Share this plan" })).toBeOnTheScreen();
  });

  it("offers resetting the plan at its end", async () => {
    await openOverview();

    await fireEvent.press(screen.getByTestId("plan-overview-sermon-thumb"));

    expect(screen.getByTestId("plan-overview-action-reset")).toBeOnTheScreen();
  });
});
