import { act, renderHook } from "@testing-library/react-native";

import { usePresence } from "@/hooks/use-presence";

// Rendered without `@tests/helpers/render` on purpose: that helper loads Expo
// Router's testing library, which swaps in Reanimated's mock — where every
// animation ends at once, so a sheet's exit could never be seen under way.

async function renderPresence(visible: boolean) {
  return renderHook(({ shown }: { shown: boolean }) => usePresence(shown), {
    initialProps: { shown: visible },
  });
}

beforeEach(() => {
  jest.useFakeTimers();
});

describe("usePresence", () => {
  it("is mounted from the start when it starts shown", async () => {
    const { result } = await renderPresence(true);

    expect(result.current.mounted).toBe(true);
  });

  it("is not mounted when it starts hidden", async () => {
    const { result } = await renderPresence(false);

    expect(result.current.mounted).toBe(false);
  });

  it("mounts the moment it's shown", async () => {
    const { result, rerender } = await renderPresence(false);

    await rerender({ shown: true });

    expect(result.current.mounted).toBe(true);
  });

  it("stays mounted right after it's hidden, while it leaves", async () => {
    const { result, rerender } = await renderPresence(true);

    await rerender({ shown: false });

    expect(result.current.mounted).toBe(true);
  });

  it("unmounts once it has left", async () => {
    const { result, rerender } = await renderPresence(true);

    await rerender({ shown: false });
    await act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(result.current.mounted).toBe(false);
  });

  it("never unmounts, not for a render, when shown again before it has left", async () => {
    const history: boolean[] = [];
    const { rerender } = await renderHook(
      ({ shown }: { shown: boolean }) => {
        const presence = usePresence(shown);
        history.push(presence.mounted);
        return presence;
      },
      { initialProps: { shown: true } },
    );
    await act(() => {
      jest.advanceTimersByTime(1000);
    });

    await rerender({ shown: false });
    await act(() => {
      jest.advanceTimersByTime(50);
    });
    await rerender({ shown: true });
    await act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(history).not.toContain(false);
  });

  it("stays mounted when shown again before it has left", async () => {
    const { result, rerender } = await renderPresence(true);
    await act(() => {
      jest.advanceTimersByTime(1000);
    });

    await rerender({ shown: false });
    await act(() => {
      jest.advanceTimersByTime(50);
    });
    await rerender({ shown: true });
    await act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(result.current.mounted).toBe(true);
  });
});
