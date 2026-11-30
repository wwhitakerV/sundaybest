import { http, HttpResponse } from "msw";
import { render, screen } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { API_URL } from "@tests/factories/api";
import { uuid } from "@tests/factories/api-plans";
import { server } from "@tests/mocks/server";
import { WordScreen } from "@/features/progress/screens/WordScreen";
import { FILTER_PILLS_HEIGHT } from "@/ui/molecules/FilterPills";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useLocalSearchParams: jest.fn(),
}));

beforeEach(() => {
  jest
    .mocked(useRouter)
    .mockReturnValue({ back: jest.fn() } as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useNavigation).mockReturnValue({ setOptions: jest.fn() });
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

/** A passage finished in a plan. */
function passage(book: string, planId: string) {
  return {
    reference: `${book} 1:1–5`,
    book,
    chapter: 1,
    verseStart: 1,
    text: "In the beginning.",
    planId,
    dayNumber: 1,
    completedAt: "2026-10-01T12:00:00.000Z",
  };
}

describe("WordScreen", () => {
  it("keeps the books' row while The Word loads, so the passages never move down when it arrives", async () => {
    server.use(http.get(`${API_URL}/v1/me/word`, () => new Promise<never>(() => {})));

    await render(<WordScreen />);

    expect(screen.getByTestId("word-books-pending")).toHaveStyle({ height: FILTER_PILLS_HEIGHT });
  });

  it("shows only a finished plan's passages, opened from its Plan complete", async () => {
    const [finished, other] = [uuid(1), uuid(2)];
    server.use(
      http.get(`${API_URL}/v1/me/word`, () =>
        HttpResponse.json({
          translation: "ESV",
          passages: [passage("Romans", finished), passage("Genesis", other)],
        }),
      ),
    );
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: finished });

    await render(<WordScreen />);

    expect(await screen.findAllByText("Romans 1:1–5")).not.toHaveLength(0);
    // Only the plan's books among the pills.
    expect(screen.queryByText("Genesis")).toBeNull();
  });
});
