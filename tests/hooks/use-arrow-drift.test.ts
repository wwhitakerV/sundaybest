// RNTL's own renderHook: this hook needs no providers.
import { renderHook } from "@testing-library/react-native";
import { withRepeat } from "react-native-reanimated";
import type * as Reanimated from "react-native-reanimated";

import { useArrowDrift } from "@/hooks/use-arrow-drift";

jest.mock("react-native-reanimated", () => {
  const actual = jest.requireActual<typeof Reanimated>("react-native-reanimated");
  return { ...actual, withRepeat: jest.fn(actual.withRepeat) };
});

describe("useArrowDrift", () => {
  it("keeps its arrow still until it's told to move", async () => {
    await renderHook(() => useArrowDrift(false));
    expect(withRepeat).not.toHaveBeenCalled();
  });

  it("drifts its arrow out and back without end once it's moving", async () => {
    await renderHook(() => useArrowDrift(true));
    // -1: repeated without end.
    expect(jest.mocked(withRepeat).mock.calls[0]?.[1]).toBe(-1);
  });
});
