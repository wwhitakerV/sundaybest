import { http, HttpResponse } from "msw";
import * as Clipboard from "expo-clipboard";
import { useNavigation, useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { act, renderHook, waitFor } from "@tests/helpers/render";
import { API_URL, aGeneration, aSermon } from "@tests/factories/api";
import { server } from "@tests/mocks/server";
import { announce } from "@/core/accessibility/announce";
import { errorFeedback } from "@/core/haptics/haptics";
import { lookUpSermon } from "@/features/plan-creation/data/look-up-sermon";
import { useNewPlanFlow } from "@/features/plan-creation/hooks/use-new-plan-flow";

jest.mock("@/core/haptics/haptics", () => ({
  tapFeedback: jest.fn(),
  selectionFeedback: jest.fn(),
  successFeedback: jest.fn(),
  warningFeedback: jest.fn(),
  errorFeedback: jest.fn(),
}));

jest.mock("@/core/accessibility/announce", () => ({ announce: jest.fn() }));

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
  useNavigation: jest.fn(),
  useIsFocused: () => true,
}));

jest.mock("expo-clipboard", () => ({
  getStringAsync: jest.fn(),
  hasStringAsync: jest.fn(() => Promise.resolve(true)),
  hasUrlAsync: jest.fn(() => Promise.resolve(false)),
  addClipboardListener: jest.fn(() => ({ remove: jest.fn() })),
}));
jest.mock("@/core/storage/recent-searches", () =>
  jest.requireActual<object>("@tests/mocks/recent-searches"),
);

const mockPush = jest.fn<void, [ExpoRouter.Href]>();
const mockExitModal = jest.fn<void, [unknown]>();
/** The app's own stack under New Plan: by default, the tabs it was opened over. */
let mockUnder = ["(tabs)"];
const LINK = aSermon().canonicalUrl;
let created: unknown[] = [];

/** Pastes a link, letting the sermon be looked up. */
async function checkLink(result: { current: ReturnType<typeof useNewPlanFlow> }, link: string) {
  await act(() => result.current.changeQuery(link));
}

/** Holds every look-up until it's answered, in the order they were asked. */
function holdLookUps() {
  const answers: ((response: Response) => void)[] = [];
  server.use(
    http.post(
      `${API_URL}/v1/sermons/resolve`,
      () => new Promise<Response>((resolve) => answers.push(resolve)),
    ),
  );
  return answers;
}

const refused = (code: string, status = 422) =>
  HttpResponse.json({ error: { code, message: "No", requestId: "r-1" } }, { status });

/** Long enough for an answer to have landed, when nothing should follow it. */
const settle = () => act(() => new Promise<void>((done) => setTimeout(done, 50)));

beforeEach(() => {
  jest.clearAllMocks();
  mockUnder = ["(tabs)"];
  created = [];
  jest.mocked(useNavigation).mockReturnValue({
    getParent: () => ({
      getState: () => ({
        index: mockUnder.length,
        routes: [...mockUnder, "(plan-creation)"].map((name) => ({ name })),
      }),
      dispatch: mockExitModal,
    }),
  });
  jest
    .mocked(useRouter)
    .mockReturnValue({ push: mockPush } as unknown as ReturnType<typeof useRouter>);
  server.use(
    http.post(`${API_URL}/v1/sermons/resolve`, () => HttpResponse.json({ sermon: aSermon() })),
    http.get(`${API_URL}/v1/plan-generations/current`, () =>
      HttpResponse.json({ generations: [] }),
    ),
    http.get(`${API_URL}/v1/sermons/discover`, () =>
      HttpResponse.json({ trending: [], popular: [], sermons: [] }),
    ),
  );
});

describe("useNewPlanFlow", () => {
  it("opens on finding a sermon, with an empty field and no error", async () => {
    const { result } = await renderHook(useNewPlanFlow);

    expect(result.current.stepIndex).toBe(0);
    expect(result.current.state).toMatchObject({
      step: "find",
      query: "",
      link: { status: "idle" },
    });
  });

  it("holds a pasted link, and takes it for a link", async () => {
    const { result } = await renderHook(useNewPlanFlow);

    await act(() => result.current.changeQuery(LINK));

    expect(result.current.state).toMatchObject({ query: LINK });
    expect(result.current.isLink).toBe(true);
  });

  it("fills the link from the clipboard on paste()", async () => {
    jest.mocked(Clipboard.getStringAsync).mockResolvedValue(LINK);
    const { result } = await renderHook(useNewPlanFlow);

    await act(() => result.current.paste());

    expect(result.current.state).toMatchObject({ query: LINK });
  });

  it("says so on a link that won't work, and stays where it is", async () => {
    const { result } = await renderHook(useNewPlanFlow);

    await checkLink(result, "https://vimeo.com/123");

    expect(result.current.stepIndex).toBe(0);
    expect(result.current.link).toMatchObject({ status: "failed", canRetry: false });
  });

  it("previews the sermon the link is for", async () => {
    const { result } = await renderHook(useNewPlanFlow);

    await checkLink(result, LINK);

    await waitFor(() => expect(result.current.stepIndex).toBe(1));
    expect(result.current.state).toHaveProperty("checked.sermonId", aSermon().id);
  });

  it("closes New Plan the moment the plan is asked for, without waiting for the server", async () => {
    server.use(
      http.post(`${API_URL}/v1/plans`, async ({ request }) => {
        created.push(await request.json());
        return new Promise<never>(() => undefined);
      }),
    );
    const { result } = await renderHook(useNewPlanFlow);
    await checkLink(result, LINK);
    await waitFor(() => expect(result.current.stepIndex).toBe(1));

    await act(() => void result.current.createMyPlan());

    expect(mockExitModal).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(created).toEqual([{ sermonId: aSermon().id, lengthDays: 5, quickCheckEnabled: true }]),
    );
    expect(aGeneration().sermonId).toBe(aSermon().id);
  });

  it("leaves the flow on leading() while finding a sermon", async () => {
    const { result } = await renderHook(useNewPlanFlow);

    await act(() => result.current.leading());

    expect(mockExitModal).toHaveBeenCalledTimes(1);
  });

  it("takes the finished study it was opened over with it, in one slide down", async () => {
    mockUnder = ["(tabs)", "study"];
    const { result } = await renderHook(useNewPlanFlow);

    await act(() => result.current.leading());

    expect(mockExitModal).toHaveBeenCalledWith({ type: "POP", payload: { count: 2 } });
  });

  it("takes the generation sheet it was opened over with it, in one slide down", async () => {
    mockUnder = ["(tabs)", "generation"];
    const { result } = await renderHook(useNewPlanFlow);

    await act(() => result.current.leading());

    expect(mockExitModal).toHaveBeenCalledWith({ type: "POP", payload: { count: 2 } });
  });

  it("steps back to finding a sermon on leading() from the preview", async () => {
    const { result } = await renderHook(useNewPlanFlow);
    await checkLink(result, LINK);
    await waitFor(() => expect(result.current.stepIndex).toBe(1));

    await act(() => result.current.leading());

    expect(result.current.stepIndex).toBe(0);
    expect(mockExitModal).not.toHaveBeenCalled();
  });

  describe("a link's answer", () => {
    it.each([
      ["SERMON_UNSUPPORTED", false, "For now, paste a YouTube sermon link."],
      [
        "SERMON_UNAVAILABLE",
        true,
        "We couldn’t open that video. Make sure it’s public and try again.",
      ],
    ])("says why on %s, felt and spoken once", async (code, canRetry, message) => {
      server.use(http.post(`${API_URL}/v1/sermons/resolve`, () => refused(code)));
      const { result } = await renderHook(useNewPlanFlow);

      await checkLink(result, LINK);

      await waitFor(() =>
        expect(result.current.link).toEqual({ status: "failed", message, canRetry }),
      );
      expect(errorFeedback).toHaveBeenCalledTimes(1);
      expect(announce).toHaveBeenCalledWith(message);
    });

    it("never stands in for a later look-up of the same link", async () => {
      const answers = holdLookUps();
      const { result } = await renderHook(useNewPlanFlow);
      await checkLink(result, LINK);
      await waitFor(() => expect(answers).toHaveLength(1));
      await act(() => result.current.changeQuery(""));
      await checkLink(result, LINK);
      await waitFor(() => expect(answers).toHaveLength(2));

      answers[0]?.(refused("SERMON_UNAVAILABLE"));
      await settle();
      expect(result.current.link).toMatchObject({ status: "checking" });
      expect(errorFeedback).not.toHaveBeenCalled();

      answers[1]?.(HttpResponse.json({ sermon: aSermon() }));
      await waitFor(() => expect(result.current.stepIndex).toBe(1));
    });

    it("is asked for once, though Search is pressed while it's out", async () => {
      const answers = holdLookUps();
      const { result } = await renderHook(useNewPlanFlow);
      await checkLink(result, LINK);
      await waitFor(() => expect(answers).toHaveLength(1));

      await act(() => result.current.submitSearch());
      await settle();

      expect(answers).toHaveLength(1);
    });

    it("is neither felt nor spoken once New Plan has closed", async () => {
      const answers = holdLookUps();
      const { result, unmount } = await renderHook(useNewPlanFlow);
      await checkLink(result, LINK);
      await waitFor(() => expect(answers).toHaveLength(1));

      await unmount();
      answers[0]?.(refused("SERMON_UNAVAILABLE"));
      await settle();

      expect(errorFeedback).not.toHaveBeenCalled();
      expect(announce).not.toHaveBeenCalled();
    });
  });

  it.each([
    ["nothing", ""],
    ["something that isn't a link", "12 Main Street, Dallas"],
  ])("says so when Paste finds %s, searching for none of it", async (_what, copied) => {
    jest.mocked(Clipboard.getStringAsync).mockResolvedValue(copied);
    const { result } = await renderHook(useNewPlanFlow);

    await act(() => result.current.paste());

    expect(result.current.state).toMatchObject({
      query: "",
      link: { status: "nothingToPaste" },
    });
    expect(errorFeedback).toHaveBeenCalledTimes(1);
    expect(announce).toHaveBeenCalledTimes(1);
  });

  it("drops a paste that arrives after a sermon's been opened", async () => {
    const answers = holdLookUps();
    let paste = (_text: string) => {};
    jest.mocked(Clipboard.getStringAsync).mockReturnValue(
      new Promise((resolve) => {
        paste = resolve;
      }),
    );
    const { result } = await renderHook(useNewPlanFlow);
    await act(() => void result.current.paste());
    await act(() =>
      result.current.openSermon({ id: "s-1", url: LINK, sermon: lookUpSermon(aSermon()) }),
    );

    paste(LINK);
    await settle();

    expect(answers).toHaveLength(0);
    expect(result.current.state).toHaveProperty("checked.sermonId", "s-1");
  });

  it("makes one plan, however many times it's pressed", async () => {
    server.use(
      http.post(`${API_URL}/v1/plans`, async ({ request }) => {
        created.push(await request.json());
        return new Promise<never>(() => undefined);
      }),
    );
    const { result } = await renderHook(useNewPlanFlow);
    await checkLink(result, LINK);
    await waitFor(() => expect(result.current.stepIndex).toBe(1));

    await act(() => {
      result.current.createMyPlan();
      result.current.createMyPlan();
    });
    await settle();

    expect(created).toHaveLength(1);
    expect(mockExitModal).toHaveBeenCalledTimes(1);
  });
});
