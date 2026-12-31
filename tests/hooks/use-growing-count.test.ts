import { act, renderHook } from "@testing-library/react-native";

import { useGrowingCount } from "@/hooks/use-growing-count";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const after = (ms: number) => act(() => jest.advanceTimersByTime(ms));

describe("useGrowingCount", () => {
  it("holds `first` until it's told to grow", async () => {
    const { result } = await renderHook(() =>
      useGrowingCount(100, { first: 6, step: 12, everyMs: 80, running: false }),
    );
    await after(1000);
    expect(result.current).toBe(6);
  });

  it("grows by `step` every `everyMs` until it's all there, never in one go", async () => {
    const { result } = await renderHook(() =>
      useGrowingCount(30, { first: 6, step: 12, everyMs: 80, running: true }),
    );
    expect(result.current).toBe(6);
    await after(79);
    expect(result.current).toBe(6);
    await after(1);
    expect(result.current).toBe(18);
    await after(80);
    expect(result.current).toBe(30);
    await after(80);
    expect(result.current).toBe(30);
  });

  it("never holds more than there are", async () => {
    const { result } = await renderHook(() =>
      useGrowingCount(4, { first: 6, step: 12, everyMs: 80, running: false }),
    );
    expect(result.current).toBe(4);
  });
});
