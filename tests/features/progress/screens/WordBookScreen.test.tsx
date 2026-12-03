import { delay, http, HttpResponse } from "msw";
import { fireEvent, render, screen, within } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { STUDY_TRANSLATION_HREF, studyHref } from "@/entities/plan";
import { tabPageHref } from "@/entities/tabs";
import { API_URL } from "@tests/factories/api";
import { aPlan } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";
import { server } from "@tests/mocks/server";
import { WordBookScreen } from "@/features/progress/screens/WordBookScreen";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";

jest.mock("@/ui/organisms/tab-bar/tab-bar-accessory", () => ({
  ...jest.requireActual<object>("@/ui/organisms/tab-bar/tab-bar-accessory"),
  useHideTabBar: jest.fn(),
}));
// The page opened from Home: Bible translation opens there, never in Progress by default.
jest.mock("@/hooks/use-focused-tab", () => ({ useFocusedTab: () => () => "home" }));
jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useLocalSearchParams: jest.fn(),
}));

const SLOW = { timeout: 10000 };
const mockBack = jest.fn();
const mockPush = jest.fn();

const PEACE = aPlan({ seed: 51 });

function passage(chapter: number, dayNumber: number) {
  return {
    reference: `Romans ${chapter}:1–5`,
    book: "Romans",
    chapter,
    verseStart: 1,
    text: `Chapter ${chapter}'s words.`,
    planId: PEACE.id,
    dayNumber,
    completedAt: "2026-10-01T12:00:00.000Z",
  };
}

function serve() {
  servePlans([PEACE]);
  server.use(
    http.get(`${API_URL}/v1/me/word`, () =>
      HttpResponse.json({ translation: "ESV", passages: [passage(8, 4), passage(5, 2)] }),
    ),
  );
}

beforeEach(() => {
  mockBack.mockClear();
  mockPush.mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ back: mockBack, push: mockPush } as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useNavigation).mockReturnValue({ setOptions: jest.fn() });
  jest.mocked(useLocalSearchParams).mockReturnValue({ book: "Romans" });
});

describe("WordBookScreen", () => {
  it("gives the book's passages in chapter order, each whole", async () => {
    serve();
    await render(<WordBookScreen />);

    const passages = await screen.findAllByTestId(
      /^word-book-passage-.*Romans \d+:1–5$/,
      undefined,
      SLOW,
    );
    expect(passages.map((item) => item.props.testID as string)).toEqual([
      expect.stringContaining("Romans 5"),
      expect.stringContaining("Romans 8"),
    ]);
    expect(
      within(passages[0]!).getByText("Chapter 5's words.", { exact: false }),
    ).toBeOnTheScreen();
  });

  it("groups the passages under the plan they were read in, its folio first", async () => {
    serve();
    await render(<WordBookScreen />);

    const group = await screen.findByTestId(`word-book-plan-${PEACE.id}`, undefined, SLOW);
    expect(within(group).getByTestId(`word-book-plan-${PEACE.id}-folio`)).toHaveTextContent(
      PEACE.title,
    );
    expect(within(group).getAllByText(/^DAY \d · ROMANS/)).toHaveLength(2);
  });

  it("opens each passage's day", async () => {
    serve();
    await render(<WordBookScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Open Day 2" }, SLOW));
    expect(mockPush).toHaveBeenCalledWith(studyHref(PEACE.id, 2));
  });

  it("steps the tab bar away, so nothing sits under it", async () => {
    serve();
    await render(<WordBookScreen />);

    await screen.findByTestId(`word-book-plan-${PEACE.id}`, undefined, SLOW);
    expect(useHideTabBar).toHaveBeenCalledWith(true);
  });

  it("says plainly when the book asked for isn't one, with a way back", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ book: "Hezekiah" });
    serve();
    await render(<WordBookScreen />);

    expect(await screen.findByTestId("word-book-not-found", undefined, SLOW)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("says it couldn't load, with Back", async () => {
    servePlans([PEACE]);
    server.use(
      http.get(`${API_URL}/v1/me/word`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    await render(<WordBookScreen />);

    expect(await screen.findByTestId("word-book-load-error", undefined, SLOW)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("says plainly when nothing's been read in the book asked for", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ book: "Genesis" });
    serve();
    await render(<WordBookScreen />);

    expect(await screen.findByTestId("word-book-not-found", undefined, SLOW)).toBeOnTheScreen();
  });

  it("waits for The Word, rather than saying the book's empty", async () => {
    servePlans([PEACE]);
    server.use(
      http.get(`${API_URL}/v1/me/word`, async () => {
        await delay("infinite");
      }),
    );
    await render(<WordBookScreen />);

    expect(await screen.findByTestId("word-book-pending", undefined, SLOW)).toBeOnTheScreen();
    expect(screen.queryByTestId("word-book-not-found")).toBeNull();
  });

  it("holds only the plan it was opened for, over Plan complete", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ book: "Romans", planId: "another-plan" });
    serve();
    await render(<WordBookScreen />);

    expect(await screen.findByTestId("word-book-not-found", undefined, SLOW)).toBeOnTheScreen();
  });

  it("offers the Bible translation in its header, opening it in the tab it's in", async () => {
    serve();
    await render(<WordBookScreen />);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Bible translation: ESV" }, SLOW),
    );
    expect(mockPush).toHaveBeenCalledWith(tabPageHref("home", "bible-translation"));
  });

  it("opens Bible translation in the study, over Plan complete", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ book: "Romans", planId: PEACE.id });
    serve();
    await render(<WordBookScreen />);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Bible translation: ESV" }, SLOW),
    );
    expect(mockPush).toHaveBeenCalledWith(STUDY_TRANSLATION_HREF);
  });
});
