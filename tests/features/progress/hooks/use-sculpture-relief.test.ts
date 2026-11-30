// RNTL's own renderHook: this hook needs no providers, and the helper's Expo Router testing
// library would put its own Reanimated mock over this one.
import { renderHook } from "@testing-library/react-native";
import { withTiming } from "react-native-reanimated";

import { useSculptureRelief } from "@/features/progress/hooks/use-sculpture-relief";

jest.mock("react-native-reanimated", () => ({
  ...jest.requireActual<object>("react-native-reanimated"),
  withTiming: jest.fn((to: number) => to),
}));
jest.mock("@/features/progress/hooks/use-kept-shaders", () => {
  const shader = {};
  return { useKeptShaders: () => () => shader };
});

const timing = jest.mocked(withTiming);
const grown = { parts: [], grownFrom: [], small: false, growKey: 0, strength: 1 };

beforeEach(() => timing.mockClear());

describe("useSculptureRelief", () => {
  it("waits, ungrown, until the phone has said whether motion is reduced", async () => {
    const { result } = await renderHook(() => useSculptureRelief({ ...grown, still: null }));
    expect(result.current?.grow.get()).toBe(0);
    expect(timing).not.toHaveBeenCalled();
  });

  it("grows once the phone says motion isn't reduced", async () => {
    const { rerender } = await renderHook(
      ({ still }: { still: boolean | null }) => useSculptureRelief({ ...grown, still }),
      { initialProps: { still: null as boolean | null } },
    );
    await rerender({ still: false });
    expect(timing).toHaveBeenCalledTimes(1);
  });

  it("is simply grown under Reduce Motion", async () => {
    const { result } = await renderHook(() => useSculptureRelief({ ...grown, still: true }));
    expect(result.current?.grow.get()).toBe(1);
    expect(timing).not.toHaveBeenCalled();
  });
});
