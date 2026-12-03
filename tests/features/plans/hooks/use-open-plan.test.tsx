import { renderHook } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { planCompleteHref } from "@/entities/plan";
import { placePlanHref } from "@/entities/tabs";
import { useOpenPlan } from "@/features/plans/hooks/use-open-plan";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useRouter: jest.fn(),
}));

const push = jest.fn();

beforeEach(() => {
  push.mockClear();
  jest.mocked(useRouter).mockReturnValue({ push } as unknown as ReturnType<typeof useRouter>);
});

async function open(finished: boolean, place: "plans" | "plan-search" = "plans") {
  const { result } = await renderHook(() => useOpenPlan(place));
  result.current("plan-1", finished);
}

describe("useOpenPlan", () => {
  it("opens an unfinished plan's overview where the reader is", async () => {
    await open(false);
    expect(push.mock.calls).toEqual([[placePlanHref("plans", "plan-1")]]);
  });

  it("opens a finished plan at Plan complete alone, saying it's reopened from Plans", async () => {
    await open(true);
    expect(push.mock.calls).toEqual([[planCompleteHref("plan-1", "plans")]]);
  });

  it("says it's reopened from Plans' search when found there", async () => {
    await open(true, "plan-search");
    expect(push.mock.calls).toEqual([[planCompleteHref("plan-1", "plan-search")]]);
  });
});
