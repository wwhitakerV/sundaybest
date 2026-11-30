import { render, screen, fireEvent } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { aPlan } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import { countReflectionAnswers } from "@/core/storage/reflection-answers";
import { NEW_PLAN_HREF } from "@/entities/plan";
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

/** Plan Complete for this plan, once its summary has arrived. */
async function renderPlanComplete(planId = FINISHED.id) {
  servePlans([FINISHED]);
  jest.mocked(useLocalSearchParams).mockReturnValue({ planId });
  await render(<PlanCompleteScreen />);
  await screen.findByTestId("plan-complete-add-sermon-button");
}

beforeEach(() => {
  mockNavigate.mockClear();
  mockPush.mockClear();
  mockExitSession.mockClear();
  jest.mocked(countReflectionAnswers).mockResolvedValue(5);
  jest.mocked(useNavigation).mockReturnValue({
    getParent: () => ({
      getState: () => ({ index: 1, routes: [{ name: "(tabs)" }, { name: "study" }] }),
      dispatch: mockExitSession,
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

    expect(screen.getByRole("header", { name: "Plan complete." })).not.toBeVisible();
    expect(screen.getByTestId("plan-complete-content-pending")).toBeOnTheScreen();
  });

  it("offers a replay of its whole opening while developing", async () => {
    await renderPlanComplete();

    expect(await screen.findByRole("button", { name: "Replay the opening" })).toBeOnTheScreen();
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

    expect(screen.getByText("5 reflections, kept on this phone")).toBeOnTheScreen();
    expect(screen.getByText("19 correct · 2 to revisit")).toBeOnTheScreen();
  });

  it("no longer asks to keep a streak going", async () => {
    await renderPlanComplete();

    expect(screen.queryByText("Add next week's sermon and keep your streak going.")).toBeNull();
  });

  it("opens New Plan over Plan complete from Add sermon, in one movement", async () => {
    await renderPlanComplete();

    expect(screen.getByText("Add sermon")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("plan-complete-add-sermon-button"));

    expect(mockPush).toHaveBeenCalledWith(NEW_PLAN_HREF);
    expect(mockExitSession).not.toHaveBeenCalled();
  });

  it("shows a Share action", async () => {
    await renderPlanComplete();

    expect(screen.getByTestId("plan-complete-share-button")).toBeOnTheScreen();
    expect(screen.getByText("Share")).toBeOnTheScreen();
  });
});
