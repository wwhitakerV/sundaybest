import { act, renderHook } from "@tests/helpers/render";
import { useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { planCompleteHref } from "@/entities/plan";
import { placePlanHref } from "@/entities/tabs";
import { useLibraryPlan } from "@/features/plans/hooks/use-library-plan";
import { aPlan, summaryOf } from "@tests/factories/api-plans";
import { servePlans } from "@tests/mocks/plans-api";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
}));

const mockPush = jest.fn<void, [ExpoRouter.Href]>();
const GOING = aPlan({ seed: 1, completedDays: 1, lengthDays: 3 });
const FINISHED = aPlan({ seed: 2, status: "completed", lengthDays: 2 });

beforeEach(() => {
  mockPush.mockClear();
  jest
    .mocked(useRouter)
    .mockReturnValue({ push: mockPush } as unknown as ReturnType<typeof useRouter>);
  servePlans([GOING, FINISHED]);
});

describe("useLibraryPlan", () => {
  it("opens a plan still going at its overview", async () => {
    const { result } = await renderHook(() => useLibraryPlan(summaryOf(GOING)));

    await act(() => result.current.open());

    expect(mockPush.mock.calls).toEqual([[placePlanHref("plans", GOING.id)]]);
  });

  it("opens a finished plan at Plan complete, in the same tap, its overview slipped in under it", async () => {
    const { result } = await renderHook(() => useLibraryPlan(summaryOf(FINISHED)));

    await act(() => result.current.open());

    expect(mockPush.mock.calls).toEqual([
      [{ pathname: "/(tabs)/plans/[planId]", params: { planId: FINISHED.id, finish: "1" } }],
      [{ ...planCompleteHref(FINISHED.id), params: { planId: FINISHED.id, finish: "1" } }],
    ]);
  });
});
