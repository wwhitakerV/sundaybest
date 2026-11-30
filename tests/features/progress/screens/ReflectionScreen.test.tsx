import { http, HttpResponse } from "msw";
import { fireEvent, render, screen, waitFor } from "@tests/helpers/render";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { studyHref } from "@/entities/plan";
import { API_URL } from "@tests/factories/api";
import { aReflectionPrompt } from "@tests/factories/api-lists";
import { uuid } from "@tests/factories/api-plans";
import { clearSavedAnswers, saveReflectionAnswer } from "@tests/mocks/reflection-answers";
import { clearSavedLines, saveReflectionLine, savedLines } from "@tests/mocks/reflection-lines";
import { server } from "@tests/mocks/server";
import { ReflectionScreen } from "@/features/progress/screens/ReflectionScreen";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useLocalSearchParams: jest.fn(),
  // Shown as the page on top, as a pushed page is: its tab bar steps away.
  useIsFocused: () => true,
}));
jest.mock("@/core/storage/reflection-answers", () =>
  jest.requireActual<object>("@tests/mocks/reflection-answers"),
);
jest.mock("@/core/storage/reflection-lines", () =>
  jest.requireActual<object>("@tests/mocks/reflection-lines"),
);

const SLOW = { timeout: 10000 };
const mockBack = jest.fn();
const mockPush = jest.fn();

const ID = uuid(1);
const PROMPT = aReflectionPrompt({
  id: ID,
  planId: uuid(9100),
  planTitle: "Peace with God",
  dayNumber: 3,
  reference: "Romans 5:1-5",
  question: "Where did you see grace this week?",
});

async function serve() {
  server.use(
    http.get(`${API_URL}/v1/me/reflections`, () => HttpResponse.json({ prompts: [PROMPT] })),
  );
  await saveReflectionAnswer("me", ID, "In my sister's patience.");
}

beforeEach(() => {
  clearSavedAnswers();
  clearSavedLines();
  mockBack.mockClear();
  mockPush.mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ back: mockBack, push: mockPush } as unknown as ReturnType<
      typeof useRouter
    >);
  jest.mocked(useNavigation).mockReturnValue({ setOptions: jest.fn() });
  jest.mocked(useLocalSearchParams).mockReturnValue({ id: ID });
});

describe("ReflectionScreen", () => {
  it("heads the reflection with its plan, its day and passage", async () => {
    await serve();
    await render(<ReflectionScreen />);

    expect(await screen.findByTestId("reflection-folio", undefined, SLOW)).toHaveTextContent(
      "Peace with God",
    );
    expect(screen.getByTestId("reflection-day-head")).toHaveTextContent("DAY 3 · ROMANS 5:1-5");
  });

  it("gives what was asked, then what was written", async () => {
    await serve();
    await render(<ReflectionScreen />);

    expect(await screen.findByTestId("reflection-question", undefined, SLOW)).toHaveTextContent(
      "Where did you see grace this week?",
    );
    expect(screen.getByTestId("reflection-answer")).toHaveTextContent("In my sister's patience.");
  });

  it("gives the lines added since, each under its date", async () => {
    await serve();
    await saveReflectionLine("me", ID, "2026-09-27", "I saw it again at work.");
    await render(<ReflectionScreen />);

    expect(
      await screen.findByText("I saw it again at work.", undefined, SLOW),
    ).toBeOnTheScreen();
  });

  it("opens the day's reflection in its study", async () => {
    await serve();
    await render(<ReflectionScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Open Day 3" }, SLOW));
    expect(mockPush).toHaveBeenCalledWith(studyHref(uuid(9100), 3, "reflect"));
  });

  it("adds today's line from the dock, saved as it's typed", async () => {
    await serve();
    await render(<ReflectionScreen />);

    await fireEvent.press(await screen.findByRole("button", { name: "Add today's line" }, SLOW));
    await fireEvent.changeText(await screen.findByTestId("your-words-line"), "Grace again.");

    await waitFor(() =>
      expect(savedLines().get(ID)?.map((line) => line.text)).toEqual(["Grace again."]),
    );
  });

  it("says plainly when the reflection isn't here, with a way back", async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: uuid(99) });
    await serve();
    await render(<ReflectionScreen />);

    expect(await screen.findByTestId("reflection-not-found", undefined, SLOW)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Back" }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("says it couldn't load, with Back beside Try again", async () => {
    server.use(
      http.get(`${API_URL}/v1/me/reflections`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    await render(<ReflectionScreen />);

    expect(await screen.findByTestId("reflection-load-error", undefined, SLOW)).toBeOnTheScreen();
  });
});
