import { fireEvent, render, screen, waitFor } from "@tests/helpers/render";
import { useLocalSearchParams, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { aPlan } from "@tests/factories/api-plans";
import { boardSentTo, forgetBoardMoves } from "@tests/mocks/plan-board";
import { forgetPlanModes, keptPlanModes } from "@tests/mocks/plan-modes";
import { servePlans } from "@tests/mocks/plans-api";
import { hasOpenedPlan } from "@/core/storage/plans-opened";
import { PlanOverviewScreen } from "@/features/plans/screens/PlanOverviewScreen";

jest.mock("@/core/haptics/haptics", () => ({
  tapFeedback: jest.fn(),
  selectionFeedback: jest.fn(),
  successFeedback: jest.fn(),
  warningFeedback: jest.fn(),
  errorFeedback: jest.fn(),
}));
jest.mock("@/core/storage/plan-modes", () => jest.requireActual("@tests/mocks/plan-modes"));
jest.mock("@/core/storage/plans-opened", () => ({
  getPlansOpened: jest.fn(() => Promise.resolve({})),
  markPlanOpened: jest.fn(() => Promise.resolve()),
  hasOpenedPlan: jest.fn(() => Promise.resolve(true)),
}));
jest.mock("@/features/formation/components/StageBoard", () =>
  jest.requireActual("@tests/mocks/plan-board"),
);
jest.mock("@/features/formation/components/TrackBoard", () =>
  jest.requireActual("@tests/mocks/plan-board"),
);
jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useLocalSearchParams: jest.fn<{ planId: string }, []>(),
  useIsFocused: () => true,
}));

/** Made since faculties: three days from Thu 1 Oct, day 1 done, day 2 today (See finished), day 3 locked. */
const INTERACTIVE = aPlan({
  seed: 1,
  title: "Grace Is Received",
  lengthDays: 3,
  completedDays: 1,
  interactive: true,
  currentDayFinished: ["see"],
  about: {
    overview: ["Grace comes before obedience."],
    scripturesReferenced: [],
    keyTakeaways: ["Grace is received, never earned."],
  },
});
/** Made before faculties: the Reader only. */
const OLDER = aPlan({ seed: 2, title: "Still Praying", lengthDays: 2 });
const DAY_2 = INTERACTIVE.days[1]!.id;

async function openPage(plan: typeof INTERACTIVE) {
  const seen = servePlans([INTERACTIVE, OLDER]);
  jest.mocked(useLocalSearchParams).mockReturnValue({ planId: plan.id });
  await render(<PlanOverviewScreen />);
  return seen;
}

/** The faculty in hand opened, as Begin or a tap on the centrepiece opens it. */
async function openFaculty() {
  fireEvent.press(await screen.findByTestId("plan-board-open"));
  return screen.findByTestId("faculty-sheet");
}

beforeEach(() => {
  forgetPlanModes();
  forgetBoardMoves();
  jest.mocked(useRouter).mockReturnValue({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  } as unknown as ReturnType<typeof useRouter>);
});

describe("a plan page with a board", () => {
  it("lands on the stage, on the first faculty of today not finished", async () => {
    await openPage(INTERACTIVE);

    expect(await screen.findByTestId("plan-board")).toBeOnTheScreen();
    expect(screen.getByTestId("plan-board-start")).toHaveTextContent(`${DAY_2}-hear`);
    expect(screen.getByTestId("plan-board-modes-option-Interactive")).toHaveProp(
      "accessibilityState",
      { selected: true },
    );
  });

  it("opens on the plan's title on its first visit to this phone", async () => {
    jest.mocked(hasOpenedPlan).mockResolvedValueOnce(false);
    await openPage(INTERACTIVE);

    await waitFor(() => expect(screen.getByTestId("plan-board-opening")).toHaveTextContent("opening"));
  });

  it("carries every day's own station and six faculties", async () => {
    await openPage(INTERACTIVE);

    expect(await screen.findByTestId("plan-board-count")).toHaveTextContent("21");
  });

  it("flips to the Reader, and keeps the Reader for the plan", async () => {
    await openPage(INTERACTIVE);
    fireEvent.press(await screen.findByTestId("plan-board-modes-option-Reader"));

    expect(await screen.findByTestId("plan-overview-title")).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-board")).toBeNull();
    expect(keptPlanModes().get(INTERACTIVE.id)).toBe("reader");
  });
});

describe("a faculty opened from the board", () => {
  it("asks its question, and shows what the sermon teaches only when asked", async () => {
    await openPage(INTERACTIVE);
    await openFaculty();

    expect(screen.getByText("Day 2: what does hear ask?")).toBeOnTheScreen();
    expect(screen.queryByTestId("faculty-sheet-answer")).toBeNull();
    fireEvent.press(screen.getByTestId("faculty-sheet-show"));
    expect(await screen.findByTestId("faculty-sheet-answer")).toBeOnTheScreen();
  });

  it("is finished by Done, which closes it and leaves the board where it was", async () => {
    const seen = await openPage(INTERACTIVE);
    await openFaculty();
    fireEvent.press(screen.getByTestId("faculty-sheet-show"));
    fireEvent.press(await screen.findByTestId("faculty-sheet-done"));

    await waitFor(() =>
      expect(seen.map((request) => `${request.method} ${request.path}`)).toContain(
        `PUT /v1/plans/${INTERACTIVE.id}/days/2/faculties/hear`,
      ),
    );
    await waitFor(() => expect(screen.queryByTestId("faculty-sheet-done")).toBeNull());
    expect(boardSentTo()).toEqual([]);
  });

  it("finishes nothing when closed without Done", async () => {
    const seen = await openPage(INTERACTIVE);
    await openFaculty();
    // The scrim is hidden from VoiceOver, the sheet beside it being modal.
    fireEvent.press(screen.getByTestId("faculty-sheet-scrim", { includeHiddenElements: true }));

    expect(seen.some((request) => request.path.includes("/faculties/"))).toBe(false);
  });
});

describe("the board's More menu", () => {
  it("holds About this plan, which opens in a sheet", async () => {
    await openPage(INTERACTIVE);
    fireEvent.press(await screen.findByTestId("plan-board-more-button"));
    fireEvent.press(await screen.findByTestId("plan-overview-more-about"));

    expect(await screen.findByText("Grace is received, never earned.")).toBeOnTheScreen();
  });

  it("holds the plan as text, where a faculty tapped glides the board to it", async () => {
    await openPage(INTERACTIVE);
    fireEvent.press(await screen.findByTestId("plan-board-more-button"));
    fireEvent.press(await screen.findByTestId("plan-overview-more-text"));
    fireEvent.press(await screen.findByTestId(`plan-text-${INTERACTIVE.days[0]!.id}-hear`));

    await waitFor(() => expect(boardSentTo()).toEqual([2]));
  });

  it("goes nowhere from a faculty of a day not open yet", async () => {
    await openPage(INTERACTIVE);
    fireEvent.press(await screen.findByTestId("plan-board-more-button"));
    fireEvent.press(await screen.findByTestId("plan-overview-more-text"));
    fireEvent.press(await screen.findByTestId(`plan-text-${INTERACTIVE.days[2]!.id}-see`));

    expect(boardSentTo()).toEqual([]);
  });
});

describe("a plan page without a board", () => {
  it("opens in the Reader, with no pills", async () => {
    await openPage(OLDER);

    expect(await screen.findByTestId("plan-overview-title")).toBeOnTheScreen();
    expect(screen.queryByTestId("plan-overview-modes")).toBeNull();
    expect(screen.queryByTestId("plan-board")).toBeNull();
  });
});
