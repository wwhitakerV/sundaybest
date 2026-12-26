import { Alert } from "react-native";
import { render, screen, fireEvent } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { aPlan } from "@tests/factories/api-plans";
import { holdRequests } from "@tests/mocks/hold-requests";
import * as planetsSeen from "@/core/storage/planet-seen-queries";
import { servePlans } from "@tests/mocks/plans-api";
import { countReflectionAnswers } from "@/core/storage/reflection-answers";
import { PlanCompleteScreen } from "@/features/plans/screens/PlanCompleteScreen";

// Notes live on the device only; the count is all Plan Complete reads.
jest.mock("@/core/storage/reflection-answers", () => ({ countReflectionAnswers: jest.fn() }));

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useLocalSearchParams: jest.fn(),
  // Plan complete is shown: its plan's planet is read as it comes on screen.
  useIsFocused: () => true,
}));

const mockNavigate = jest.fn<void, [ExpoRouter.Href]>();
const mockPush = jest.fn<void, [ExpoRouter.Href]>();
const mockExitSession = jest.fn<void, [unknown]>();

/** Seven days done; every Quick Check right but two answers on day 1. */
const FINISHED = (() => {
  const plan = aPlan({ seed: 4, title: "Break the Cycle", status: "completed", lengthDays: 7 });
  return {
    ...plan,
    days: plan.days.map((day) =>
      day.dayNumber === 1 && day.quickCheck
        ? { ...day, quickCheck: { ...day.quickCheck, correctCount: 1 } }
        : day,
    ),
  };
})();

/** Plan Complete for this plan, once the plan itself has arrived (its planet may not have). */
async function renderPlanCompleteFound() {
  servePlans([FINISHED]);
  jest.mocked(useLocalSearchParams).mockReturnValue({ planId: FINISHED.id });
  await render(<PlanCompleteScreen />);
  await screen.findByTestId("plan-complete-feature");
}

/** Plan Complete for this plan, once its summary has arrived. */
async function renderPlanComplete(planId = FINISHED.id) {
  servePlans([FINISHED]);
  jest.mocked(useLocalSearchParams).mockReturnValue({ planId });
  await render(<PlanCompleteScreen />);
  await screen.findByTestId("plan-complete-reset-button");
}

afterEach(() => jest.restoreAllMocks());

beforeEach(() => {
  mockNavigate.mockClear();
  mockPush.mockClear();
  mockExitSession.mockClear();
  jest.mocked(countReflectionAnswers).mockResolvedValue(5);
  // Neither the page nor its sheet says it's come in: it's checked as it first draws.
  jest.mocked(useNavigation).mockReturnValue({
    addListener: () => () => undefined,
    getParent: () => ({
      getState: () => ({ index: 1, routes: [{ name: "(tabs)" }, { name: "study" }] }),
      dispatch: mockExitSession,
      addListener: () => () => undefined,
    }),
  });
  jest
    .mocked(useRouter)
    .mockReturnValue({ navigate: mockNavigate, push: mockPush } as unknown as ReturnType<
      typeof useRouter
    >);
});

// The page's words fade in after its opening; Jest's Reanimated stand-in fixes a style as it
// first renders, so what follows the opening is checked as on the page.
describe("PlanCompleteScreen", () => {
  it("opens with nothing but its planet while the plan's on its way", async () => {
    servePlans([FINISHED]);
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: FINISHED.id });
    await render(<PlanCompleteScreen />);

    expect(screen.getByTestId("plan-complete-content-pending")).toBeOnTheScreen();
  });

  it("draws no close while its plan is here but its planet isn't yet, so the close comes in once", async () => {
    jest.spyOn(planetsSeen, "usePlanetsSeen").mockReturnValue(null);
    await renderPlanCompleteFound();

    expect(screen.queryByTestId("plan-complete-close-button")).toBeNull();
  });

  it("draws no close while the plan is still on its way, so it isn't taken away as the plan comes", async () => {
    servePlans([FINISHED]);
    holdRequests();
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: FINISHED.id });
    await render(<PlanCompleteScreen />);

    expect(screen.queryByTestId("plan-complete-close-button")).toBeNull();
  });

  it("draws its close once its planet is known", async () => {
    await renderPlanComplete();

    expect(screen.getByTestId("plan-complete-close-button")).toBeOnTheScreen();
  });

  it("is addressable as plan-complete-screen", async () => {
    await renderPlanComplete();

    expect(screen.getByTestId("plan-complete-screen")).toBeOnTheScreen();
  });

  it("says so for a plan the server doesn't have, with the way out of the session", async () => {
    servePlans([FINISHED]);
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ planId: "00000000-0000-4000-8000-00000000dead" });
    await render(<PlanCompleteScreen />);

    expect(
      await screen.findByTestId("plan-complete-not-found", undefined, { timeout: 10000 }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-complete-screen")).toBeNull();
    await fireEvent.press(screen.getByTestId("plan-complete-not-found-action"));
    expect(mockExitSession).toHaveBeenCalledTimes(1);
  });

  it("is headed Plan complete., as Progress is headed", async () => {
    await renderPlanComplete();

    expect(screen.getByRole("header", { name: "Plan complete." })).toBeOnTheScreen();
  });

  it("features the plan as Progress does: its title and its planet's room", async () => {
    await renderPlanComplete();

    expect(screen.getByRole("header", { name: "Break the Cycle" })).toBeOnTheScreen();
    expect(screen.getByTestId("plan-complete-feature-room")).toBeOnTheScreen();
  });

  it("closes from its button, sliding the study away to where it was started", async () => {
    await renderPlanComplete();

    expect(screen.getByLabelText("Close")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("plan-complete-close-button"));

    expect(mockExitSession).toHaveBeenCalledTimes(1);
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("says what the plan gathered on Progress's rows", async () => {
    await renderPlanComplete();

    expect(screen.getByText("5 reflections")).toBeOnTheScreen();
    expect(screen.getByText("19 of 21 remembered")).toBeOnTheScreen();
  });

  it("sets no Progress totals heading: its rows count this plan only", async () => {
    await renderPlanComplete();

    expect(screen.queryByTestId("progress-rows-heading")).toBeNull();
  });

  it("no longer asks to keep a streak going", async () => {
    await renderPlanComplete();

    expect(screen.queryByText("Add next week's sermon and keep your streak going.")).toBeNull();
  });

  it("offers Reset plan, asking first", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => undefined);
    await renderPlanComplete();

    expect(screen.getByText("Reset plan")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("plan-complete-reset-button"));

    expect(alert).toHaveBeenCalledWith("Reset this plan?", expect.any(String), expect.any(Array));
    expect(mockExitSession).not.toHaveBeenCalled();
  });

  it("shows a Share action", async () => {
    await renderPlanComplete();

    expect(screen.getByTestId("plan-complete-share-button")).toBeOnTheScreen();
    expect(screen.getByText("Share")).toBeOnTheScreen();
  });
});
