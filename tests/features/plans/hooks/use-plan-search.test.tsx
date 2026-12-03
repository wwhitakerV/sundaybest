import { Keyboard } from "react-native";
import { http, HttpResponse } from "msw";
import { act, renderHook, waitFor } from "@tests/helpers/render";
import { useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { planCompleteHref } from "@/entities/plan";
import { placePlanHref } from "@/entities/tabs";
import { API_URL } from "@tests/factories/api";
import { aPlan, summaryOf } from "@tests/factories/api-plans";
import { server } from "@tests/mocks/server";
import { usePlanSearch } from "@/features/plans/hooks/use-plan-search";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
}));

const mockPush = jest.fn<void, [ExpoRouter.Href]>();
const mockBack = jest.fn<void, []>();

beforeEach(() => {
  jest
    .mocked(useRouter)
    .mockReturnValue({ push: mockPush, back: mockBack } as unknown as ReturnType<typeof useRouter>);
});

describe("usePlanSearch", () => {
  it("opens a plan found on top of the search, in one movement: Back returns to the results", async () => {
    const { result } = await renderHook(() => usePlanSearch());

    await act(() => result.current.open("plan-1"));

    expect(mockPush).toHaveBeenCalledWith(placePlanHref("plan-search", "plan-1"));
    expect(mockBack).not.toHaveBeenCalled();
  });

  it("opens a finished plan found at its Plan complete, saying it's reopened from the search", async () => {
    const finished = aPlan({ seed: 7, status: "completed", lengthDays: 2 });
    server.use(
      http.get(`${API_URL}/v1/plans/search`, () =>
        HttpResponse.json({ results: [{ plan: summaryOf(finished), matched: "title" }] }),
      ),
    );
    const { result } = await renderHook(() => usePlanSearch());
    await act(() => result.current.setWords("finished"));
    await waitFor(() => expect(result.current.rows).toHaveLength(1), { timeout: 5000 });

    await act(() => result.current.open(finished.id));

    expect(mockPush).toHaveBeenCalledWith(planCompleteHref(finished.id, "plan-search"));
  });

  it("puts the keyboard away as the plan opens", async () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    const { result } = await renderHook(() => usePlanSearch());

    await act(() => result.current.open("plan-1"));

    expect(dismiss).toHaveBeenCalled();
  });

  it("closes, back to Plans", async () => {
    const { result } = await renderHook(() => usePlanSearch());

    await act(() => result.current.close());

    expect(mockBack).toHaveBeenCalled();
  });
});
