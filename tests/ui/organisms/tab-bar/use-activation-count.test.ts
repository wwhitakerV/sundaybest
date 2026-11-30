import { renderHook } from "@testing-library/react-native";

import { useActivationCount } from "@/ui/organisms/tab-bar/use-activation-count";

describe("useActivationCount", () => {
  it("does not count being active on mount", async () => {
    const { result } = await renderHook(() => useActivationCount(true));

    expect(result.current).toBe(0);
  });

  it("counts each flip from inactive to active", async () => {
    const { result, rerender } = await renderHook(
      ({ active }: { active: boolean }) => useActivationCount(active),
      {
        initialProps: { active: false },
      },
    );

    await rerender({ active: true });
    await rerender({ active: false });
    await rerender({ active: true });

    expect(result.current).toBe(2);
  });

  it("does not count becoming inactive", async () => {
    const { result, rerender } = await renderHook(
      ({ active }: { active: boolean }) => useActivationCount(active),
      {
        initialProps: { active: true },
      },
    );

    await rerender({ active: false });

    expect(result.current).toBe(0);
  });
});
