import { http, HttpResponse } from "msw";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { fireEvent, render, screen, within } from "@tests/helpers/render";
import { useLocalSearchParams, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { reflectionHref } from "@/entities/plan";
import { API_URL } from "@tests/factories/api";
import { aReflectionPrompt } from "@tests/factories/api-lists";
import { uuid } from "@tests/factories/api-plans";
import * as answers from "@tests/mocks/reflection-answers";
import { clearSavedAnswers, saveReflectionAnswer } from "@tests/mocks/reflection-answers";
import { clearSavedLines } from "@tests/mocks/reflection-lines";
import { forgetShownSearches } from "@tests/mocks/searches-shown";
import { server } from "@tests/mocks/server";
import { getFootAboveTabBar } from "@/ui/organisms/frame-edges";
import { YourWordsScreen } from "@/features/progress/screens/YourWordsScreen";
import { useHideTabBar } from "@/ui/organisms/tab-bar/tab-bar-accessory";

jest.mock("@/ui/organisms/tab-bar/tab-bar-accessory", () => ({
  ...jest.requireActual<object>("@/ui/organisms/tab-bar/tab-bar-accessory"),
  useHideTabBar: jest.fn(),
}));
jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useLocalSearchParams: jest.fn(),
}));
jest.mock("@/core/storage/reflection-answers", () =>
  jest.requireActual<object>("@tests/mocks/reflection-answers"),
);
jest.mock("@/core/storage/reflection-lines", () =>
  jest.requireActual<object>("@tests/mocks/reflection-lines"),
);
jest.mock("@/core/storage/searches-shown", () =>
  jest.requireActual<object>("@tests/mocks/searches-shown"),
);

const SLOW = { timeout: 10000 };
const mockBack = jest.fn();
const mockPush = jest.fn();

const PEACE = uuid(9100);
const HOPE = uuid(9101);

/** Peace: days 3 and 1 written; Hope: day 2. */
const PROMPTS = [
  aReflectionPrompt({ id: uuid(1), planId: PEACE, dayNumber: 3, question: "Day three asked?" }),
  aReflectionPrompt({ id: uuid(2), planId: PEACE, dayNumber: 1, question: "Day one asked?" }),
  aReflectionPrompt({
    id: uuid(3),
    planId: HOPE,
    planTitle: "Living Hope",
    dayNumber: 2,
    reference: "1 Peter 1:3-9",
    question: "Hope asked?",
  }),
  aReflectionPrompt({ id: uuid(4), planId: PEACE, dayNumber: 2, question: "Never answered?" }),
];

async function serve(prompts = PROMPTS, written = [uuid(1), uuid(2), uuid(3)]) {
  server.use(http.get(`${API_URL}/v1/me/reflections`, () => HttpResponse.json({ prompts })));
  for (const id of written) await saveReflectionAnswer("me", id, `Wrote for ${id}`);
}

afterEach(() => jest.restoreAllMocks());

beforeEach(() => {
  forgetShownSearches();
  clearSavedAnswers();
  clearSavedLines();
  mockBack.mockClear();
  mockPush.mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ back: mockBack, push: mockPush } as unknown as ReturnType<typeof useRouter>);
  jest.mocked(useLocalSearchParams).mockReturnValue({});
});

describe("YourWordsScreen", () => {
  it("heads the list with the Bible and how many are written", async () => {
    await serve();
    await render(<YourWordsScreen />);

    expect(await screen.findByTestId("your-words-caption", undefined, SLOW)).toHaveTextContent(
      "3 reflections · on this phone",
    );
    expect(screen.getByLabelText(/across the Bible/)).toBeOnTheScreen();
    expect(screen.getByText("Your reflections, kept on this phone.")).toBeOnTheScreen();
  });

  it("lists what's written under each plan, by day, leaving out what isn't", async () => {
    await serve();
    await render(<YourWordsScreen />);

    const peace = await screen.findByTestId(`your-words-plan-${PEACE}`, undefined, SLOW);
    const rows = within(peace).getAllByTestId(/^your-words-reflection-/);
    expect(rows.map((row) => row.props.testID as string)).toEqual([
      `your-words-reflection-${uuid(2)}`,
      `your-words-reflection-${uuid(1)}`,
    ]);
    expect(screen.queryByText("Never answered?")).toBeNull();
  });

  it("opens a reflection", async () => {
    await serve();
    await render(<YourWordsScreen />);

    await fireEvent.press(
      await screen.findByTestId(`your-words-reflection-${uuid(1)}`, undefined, SLOW),
    );
    expect(mockPush).toHaveBeenCalledWith(reflectionHref(uuid(1), null));
  });

  it("holds only the plan it was opened for, its reflections opening there", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ planId: HOPE });
    await serve();
    await render(<YourWordsScreen />);

    await fireEvent.press(
      await screen.findByTestId(`your-words-reflection-${uuid(3)}`, undefined, SLOW),
    );
    expect(screen.queryByTestId(`your-words-plan-${PEACE}`)).toBeNull();
    expect(mockPush).toHaveBeenCalledWith(reflectionHref(uuid(3), HOPE));
  });

  it("offers a search once there are two", async () => {
    await serve();
    await render(<YourWordsScreen />);

    expect(
      await screen.findByRole("button", { name: "Search your reflections" }, SLOW),
    ).toBeOnTheScreen();
  });

  it("says nothing's written yet, the Bible still whole", async () => {
    await serve(PROMPTS, []);
    await render(<YourWordsScreen />);

    expect(await screen.findByText("Nothing written yet", undefined, SLOW)).toBeOnTheScreen();
    expect(screen.getByLabelText(/across the Bible/)).toBeOnTheScreen();
  });

  it("says it couldn't load your words, with Back", async () => {
    server.use(
      http.get(`${API_URL}/v1/me/reflections`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    await render(<YourWordsScreen />);

    expect(await screen.findByTestId("your-words-load-error", undefined, SLOW)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("says it couldn't read this phone's words, rather than that nothing's written", async () => {
    await serve();
    jest.spyOn(answers, "getAllReflectionEntries").mockRejectedValue(new Error("disk"));
    await render(<YourWordsScreen />);

    expect(await screen.findByTestId("your-words-load-error", undefined, SLOW)).toBeOnTheScreen();
    expect(screen.queryByText("Nothing written yet")).toBeNull();
  });

  it("narrows the list to what's searched, and says when nothing matches", async () => {
    await serve();
    await render(<YourWordsScreen />);

    await fireEvent.press(
      await screen.findByRole("button", { name: "Search your reflections" }, SLOW),
    );
    await fireEvent.changeText(screen.getByTestId("your-words-search"), "Hope asked");
    expect(await screen.findByTestId(`your-words-reflection-${uuid(3)}`)).toBeOnTheScreen();
    expect(screen.queryByTestId(`your-words-reflection-${uuid(1)}`)).toBeNull();

    await fireEvent.changeText(screen.getByTestId("your-words-search"), "zzzz");
    expect(await screen.findByTestId("your-words-no-match")).toBeOnTheScreen();
  });

  it("offers no search with one reflection", async () => {
    await serve(PROMPTS, [uuid(1)]);
    await render(<YourWordsScreen />);

    await screen.findByTestId(`your-words-reflection-${uuid(1)}`, undefined, SLOW);
    expect(screen.queryByRole("button", { name: "Search your reflections" })).toBeNull();
  });

  it("ends its last row clear of the tab bar", async () => {
    await serve();
    await render(<YourWordsScreen />);
    await screen.findByTestId("your-words-caption", undefined, SLOW);

    const list = screen.getByTestId("your-words-screen-scroll");
    const style = StyleSheet.flatten(list.props.contentContainerStyle as StyleProp<ViewStyle>);
    expect(style.paddingBottom).toBeGreaterThanOrEqual(getFootAboveTabBar(0, 0));
  });

  it("shows each reflection's question, a glimpse of what was written, and its day", async () => {
    await serve();
    await render(<YourWordsScreen />);

    const entry = await screen.findByTestId(`your-words-reflection-${uuid(1)}`, undefined, SLOW);
    expect(entry).toHaveTextContent(/Day three asked\?/);
    expect(entry).toHaveTextContent(new RegExp(`“Wrote for ${uuid(1)}`));
    expect(entry).toHaveTextContent(/Day 3$/);
  });

  it("steps the tab bar away while a search is open, so its field is never under it", async () => {
    await serve();
    await render(<YourWordsScreen />);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Search your reflections" }, SLOW),
    );

    expect(useHideTabBar).toHaveBeenLastCalledWith(true);
  });

  it("keeps the tab bar while no search is open", async () => {
    await serve();
    await render(<YourWordsScreen />);
    await screen.findByTestId("your-words-caption", undefined, SLOW);

    expect(useHideTabBar).toHaveBeenLastCalledWith(false);
  });

  it("always shows a reflection's whole question, never cut short", async () => {
    await serve();
    await render(<YourWordsScreen />);

    const entry = await screen.findByTestId(`your-words-reflection-${uuid(1)}`, undefined, SLOW);
    expect(within(entry).getByText("Day three asked?").props.numberOfLines).toBeUndefined();
  });
});
