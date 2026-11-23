import { render, screen, fireEvent, waitFor } from "@tests/helpers/render";
import { useLocalSearchParams, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { aPlan } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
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
  useLocalSearchParams: jest.fn<{ planId: string }, []>(),
  // The screen's shown — so the tab bar and status bar may follow it.
  useIsFocused: () => true,
}));

const mockPush = jest.fn<void, [ExpoRouter.Href]>();
const mockReplace = jest.fn<void, [ExpoRouter.Href]>();
const mockBack = jest.fn<void, []>();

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
  render(<PlanOverviewScreen />);
  await screen.findByTestId("plan-overview-title");
  return seen;
}

beforeEach(() => {
  mockPush.mockClear();
  mockReplace.mockClear();
  mockBack.mockClear();
  jest.mocked(useRouter).mockReturnValue({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
  } as unknown as ReturnType<typeof useRouter>);
});

describe("PlanOverviewScreen", () => {
  it("is addressable as plan-overview-screen", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-screen")).toBeVisible();
  });

  it("shows the plan's shape, and the way back, while it's on its way", () => {
    servePlans([ACTIVE]);
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: ACTIVE.id });
    render(<PlanOverviewScreen />);

    expect(screen.getByTestId("plan-overview-content-pending")).toBeOnTheScreen();
    expect(screen.getByTestId("plan-overview-back-button-loading")).toBeOnTheScreen();
  });

  it("says so, with the way back, for a plan it can't load", async () => {
    servePlans([ACTIVE]);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ planId: "00000000-0000-4000-8000-00000000dead" });
    render(<PlanOverviewScreen />);

    expect(
      await screen.findByRole("header", { name: "Couldn't load this plan" }, { timeout: 10000 }),
    ).toBeVisible();
    fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("keeps the sermon small at the top: its title and the channel that posted it", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-title")).toHaveTextContent(
      "Today I Choose to Be a Blessing",
    );
    expect(screen.getByTestId("plan-overview-channel")).toHaveTextContent("VOUS Church");
  });

  it("opens on the day it's on, named as today", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-day-label")).toHaveTextContent("DAY 2 · TODAY");
    expect(screen.getByTestId("plan-overview-day-title")).toHaveTextContent(/Day 2 reading/);
  });

  it("continues the day at the step waiting, naming it", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-continue-button")).toHaveAccessibleName(
      "Continue · Reflect",
    );
    fireEvent.press(screen.getByTestId("plan-overview-continue-button"));
    expect(mockPush).toHaveBeenCalledWith(studyHref(ACTIVE.id, 2, "reflect"));
  });

  it("has every step in view, the Quick Check last among them", async () => {
    await openOverview();

    for (const step of ["read", "scripture", "reflect", "pray", "quickCheck"]) {
      expect(screen.getByTestId(`plan-overview-step-${step}`)).toBeOnTheScreen();
    }
  });

  it("ticks the steps of the day that are done, and marks the one waiting", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-step-read")).toHaveAccessibleName(/^Read, done/);
    expect(screen.getByTestId("plan-overview-step-reflect")).toHaveAccessibleName(/^Reflect, next/);
    expect(screen.getByTestId("plan-overview-step-reflect-chevron")).toBeOnTheScreen();
  });

  it("holds today's Quick Check until the day's steps are done", async () => {
    await openOverview();

    expect(screen.getByTestId("plan-overview-step-quickCheck")).toBeDisabled();
  });

  it("opens any open step from its row", async () => {
    await openOverview();

    fireEvent.press(screen.getByTestId("plan-overview-step-scripture"));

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

  it("shows another day when its pill's tapped, with a selection haptic", async () => {
    await openOverview();

    fireEvent.press(screen.getByTestId("plan-overview-day-1"));

    expect(screen.getByTestId("plan-overview-day-label")).toHaveTextContent(/^DAY 1 · FINISHED/);
    expect(screen.getByTestId("plan-overview-continue-button")).toHaveAccessibleName(
      "Review Day 1",
    );
    expect(selectionFeedback).toHaveBeenCalledTimes(1);
  });

  it("says when a locked day opens, and won't open it", async () => {
    await openOverview();

    fireEvent.press(screen.getByTestId("plan-overview-day-4"));

    expect(screen.getByTestId("plan-overview-day-label")).toHaveTextContent(/OPENS OCT 4/);
    expect(screen.getByTestId("plan-overview-step-read")).toBeDisabled();
    fireEvent.press(screen.getByTestId("plan-overview-continue-button"));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("opens a finished day's Quick Check from its row", async () => {
    await openOverview();

    fireEvent.press(screen.getByTestId("plan-overview-day-1"));
    fireEvent.press(screen.getByTestId("plan-overview-step-quickCheck"));

    expect(mockPush).toHaveBeenCalledWith(quickCheckHref(ACTIVE.id, 1));
  });

  it("starts a plan that hasn't been started on its first day", async () => {
    const seen = await openOverview(READY);

    expect(screen.getByTestId("plan-overview-continue-button")).toHaveAccessibleName("Start Day 1");
    fireEvent.press(screen.getByTestId("plan-overview-continue-button"));
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith(studyHref(READY.id, 1, "read")));
    expect(seen).toContainEqual(
      expect.objectContaining({ method: "POST", path: `/v1/plans/${READY.id}/start` }),
    );
  });

  it("opens About this plan from the header's info button", async () => {
    await openOverview();

    fireEvent.press(screen.getByTestId("plan-overview-about-button"));

    expect(screen.getByTestId("plan-overview-about-sheet")).toBeOnTheScreen();
  });

  it("goes back to the page it was opened from when the back action is pressed", async () => {
    await openOverview();

    fireEvent.press(screen.getByTestId("plan-overview-back-button"));

    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});

describe("PlanOverviewScreen's More menu", () => {
  it("is closed until More is pressed", async () => {
    await openOverview();

    expect(screen.queryByTestId("plan-overview-more-menu")).toBeNull();
  });

  it("opens its menu from the header's More button", async () => {
    await openOverview();

    fireEvent.press(screen.getByTestId("plan-overview-more-button"));

    expect(screen.getByTestId("plan-overview-more-menu")).toBeOnTheScreen();
    expect(screen.getByTestId("plan-overview-more-reminder")).toBeOnTheScreen();
    expect(screen.getByTestId("plan-overview-more-how-made")).toBeOnTheScreen();
    expect(screen.getByTestId("plan-overview-more-reset")).toBeOnTheScreen();
  });
});
