import { http, HttpResponse } from "msw";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { fireEvent, render, screen, within } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { wordBookHref } from "@/entities/plan";
import { API_URL } from "@tests/factories/api";
import { uuid } from "@tests/factories/api-plans";
import { server } from "@tests/mocks/server";
import { getFootAboveTabBar } from "@/ui/organisms/frame-edges";
import { WordScreen } from "@/features/progress/screens/WordScreen";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useLocalSearchParams: jest.fn(),
}));

const SLOW = { timeout: 10000 };
const mockBack = jest.fn();
const mockPush = jest.fn();

/** A passage finished in a plan. */
function passage(book: string, chapter: number, planId = uuid(1)) {
  return {
    reference: `${book} ${chapter}:1–5`,
    book,
    chapter,
    verseStart: 1,
    text: "In the beginning.",
    planId,
    dayNumber: 1,
    completedAt: "2026-10-01T12:00:00.000Z",
  };
}

function serve(passages: ReturnType<typeof passage>[]) {
  server.use(
    http.get(`${API_URL}/v1/me/word`, () => HttpResponse.json({ translation: "ESV", passages })),
  );
}

beforeEach(() => {
  mockBack.mockClear();
  mockPush.mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ back: mockBack, push: mockPush } as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useNavigation).mockReturnValue({ setOptions: jest.fn() });
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

describe("WordScreen", () => {
  it("heads the list with the Bible and how much has been read", async () => {
    serve([passage("Romans", 5), passage("Romans", 8), passage("Psalms", 23)]);
    await render(<WordScreen />);

    expect(await screen.findByTestId("word-caption", undefined, SLOW)).toHaveTextContent(
      "2 books · 3 passages",
    );
    expect(screen.getByText("The Bible passages you've studied.")).toBeOnTheScreen();
  });

  it("lists the books read under their Testament, each with its count", async () => {
    serve([passage("Romans", 5), passage("Romans", 8), passage("Psalms", 23)]);
    await render(<WordScreen />);

    const newTestament = await screen.findByTestId("word-testament-NEW TESTAMENT", undefined, SLOW);
    expect(within(newTestament).getByTestId("word-book-Romans")).toHaveTextContent(/2 passages/);
    expect(screen.getByTestId("word-testament-OLD TESTAMENT")).toHaveTextContent(/Psalms/);
  });

  it("opens a book's passages", async () => {
    serve([passage("Romans", 5)]);
    await render(<WordScreen />);

    await fireEvent.press(await screen.findByTestId("word-book-Romans", undefined, SLOW));
    expect(mockPush).toHaveBeenCalledWith(wordBookHref("Romans", null));
  });

  it("shows only a finished plan's books, opened from its Plan complete", async () => {
    const [finished, other] = [uuid(1), uuid(2)];
    serve([passage("Romans", 5, finished), passage("Genesis", 1, other)]);
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: finished });
    await render(<WordScreen />);

    await fireEvent.press(await screen.findByTestId("word-book-Romans", undefined, SLOW));
    expect(screen.queryByTestId("word-book-Genesis")).toBeNull();
    expect(mockPush).toHaveBeenCalledWith(wordBookHref("Romans", finished));
  });

  it("says where the first passage will go, the Bible still whole", async () => {
    serve([]);
    await render(<WordScreen />);

    expect(
      await screen.findByText("Your first passage will appear here.", undefined, SLOW),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("word-map")).toBeOnTheScreen();
  });

  it("says it couldn't load, with Back", async () => {
    server.use(
      http.get(`${API_URL}/v1/me/word`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    await render(<WordScreen />);

    expect(await screen.findByTestId("word-load-error", undefined, SLOW)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("ends its last row clear of the tab bar", async () => {
    serve([passage("Romans", 5)]);
    await render(<WordScreen />);
    await screen.findByTestId("word-caption", undefined, SLOW);

    const list = screen.getByTestId("word-screen-scroll");
    const style = StyleSheet.flatten(list.props.contentContainerStyle as StyleProp<ViewStyle>);
    expect(style.paddingBottom).toBeGreaterThanOrEqual(getFootAboveTabBar(0, 0));
  });

  it("sets each book's name firm, the thing the list is scanned by", async () => {
    serve([passage("Romans", 5)]);
    await render(<WordScreen />);

    const entry = await screen.findByTestId("word-book-Romans", undefined, SLOW);
    expect(within(entry).getByText("Romans")).toHaveStyle({ fontWeight: "600" });
  });
});
