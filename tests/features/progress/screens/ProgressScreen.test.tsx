import { http, HttpResponse } from "msw";
import { render, screen, fireEvent } from "@tests/helpers/render";
import { useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { API_URL } from "@tests/factories/api";
import { PROGRESS_NOW, serveProgress } from "@tests/factories/api-progress";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";
import { ProgressScreen } from "@/features/progress/screens/ProgressScreen";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  // Progress is shown: its plan's planet is read as it comes on screen.
  useIsFocused: () => true,
}));

const mockPush = jest.fn<void, [ExpoRouter.Href]>();

// "Today" is Wednesday 23 September 2026; eight passages have been finished in all.

/** Progress, once what the reader has gathered has arrived — with no plan to feature. */
async function openProgress(week: Parameters<typeof serveProgress>[1] = {}) {
  const asked = serveProgress({}, week);
  servePlans([]);
  await render(<ProgressScreen />);
  await screen.findByTestId("progress-rows", undefined, { timeout: 10000 });
  return asked;
}

beforeEach(() => {
  jest.useFakeTimers({ now: PROGRESS_NOW, advanceTimers: true });
  mockPush.mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ push: mockPush } as unknown as ReturnType<typeof useRouter>);
});

afterEach(() => {
  jest.useRealTimers();
});

describe("ProgressScreen", () => {
  it("is addressable as progress-screen", async () => {
    await openProgress();

    expect(screen.getByTestId("progress-screen")).toBeOnTheScreen();
  });

  it("is headed Progress.", async () => {
    await openProgress();

    expect(screen.getByRole("header", { name: "Progress." })).toBeVisible();
  });

  it("counts what's been studied in all, on The Word's row", async () => {
    await openProgress();

    expect(screen.getByTestId("progress-row-word")).toHaveTextContent(/8 passages across 1 book/);
  });

  it("opens The Word from its row", async () => {
    await openProgress();

    await fireEvent.press(screen.getByTestId("progress-row-word"));

    expect(mockPush).toHaveBeenCalledWith("/progress/word");
  });

  it("has no Quick Check row before any Quick Check is answered", async () => {
    await openProgress();

    expect(screen.queryByTestId("progress-row-quickCheck")).toBeNull();
  });

  it("says how many Quick Check answers were right and how many to revisit, once there are some", async () => {
    await openProgress({ summary: { passageCount: 8, bookCount: 1, right: 3, missed: 1 } });

    expect(screen.getByTestId("progress-row-quickCheck")).toHaveTextContent(
      /3 correct · 1 to revisit/,
    );
  });

  it("says so, with a way to try again, when the week can't be loaded", async () => {
    serveProgress();
    servePlans([]);
    server.use(
      http.get(`${API_URL}/v1/me/week`, () =>
        HttpResponse.json({ error: { code: "unavailable" } }, { status: 503 }),
      ),
    );
    await render(<ProgressScreen />);

    expect(await screen.findByTestId("progress-load-error", {}, { timeout: 10000 })).toBeVisible();
  });
});
