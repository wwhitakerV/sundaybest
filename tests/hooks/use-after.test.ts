import { act, renderHook } from "@testing-library/react-native";

import { useAfter } from "@/hooks/use-after";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("useAfter", () => {
  it("is false until `ms` has passed since it was first drawn, then true for good", async () => {
    const { result, rerender } = await renderHook(() => useAfter(600));
    expect(result.current).toBe(false);

    await act(() => jest.advanceTimersByTime(599));
    expect(result.current).toBe(false);
    await act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe(true);

    await rerender({});
    expect(result.current).toBe(true);
  });
});
