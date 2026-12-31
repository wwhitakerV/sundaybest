import { act, renderHook } from "@testing-library/react-native";
import { useNavigation } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { usePageUp } from "@/hooks/use-page-up";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useNavigation: jest.fn(),
}));

type Listener = (event: { data?: { closing?: boolean } | undefined }) => void;

/** Something that says when its transition ends: a page, or the sheet it's in. */
function aTransition() {
  const listeners = new Set<Listener>();
  return {
    addListener: (_type: string, listener: Listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    end: (closing: boolean) =>
      act(() => [...listeners].forEach((listener) => listener({ data: { closing } }))),
  };
}

let sheet = aTransition();
let page = aTransition();

beforeEach(() => {
  sheet = aTransition();
  page = aTransition();
  jest.mocked(useNavigation).mockReturnValue({
    getParent: () => sheet,
    addListener: page.addListener,
  });
});

describe("usePageUp", () => {
  it("isn't up while the page is still coming in", async () => {
    const { result } = await renderHook(() => usePageUp());
    expect(result.current).toBe(false);
  });

  it("is up once the sheet it's in is fully up", async () => {
    const { result } = await renderHook(() => usePageUp());
    await sheet.end(false);
    expect(result.current).toBe(true);
  });

  it("is up once the page itself has come in, pushed inside its sheet", async () => {
    const { result } = await renderHook(() => usePageUp());
    await page.end(false);
    expect(result.current).toBe(true);
  });

  it("isn't up as it goes away", async () => {
    const { result } = await renderHook(() => usePageUp());
    await page.end(true);
    expect(result.current).toBe(false);
  });

  it("is up for a page in no sheet once it has come in", async () => {
    jest.mocked(useNavigation).mockReturnValue({
      getParent: () => undefined,
      addListener: page.addListener,
    });
    const { result } = await renderHook(() => usePageUp());
    await page.end(false);
    expect(result.current).toBe(true);
  });

  it("is up anyway once `atMost` has passed, if no transition ever says so", async () => {
    jest.useFakeTimers();
    try {
      const { result } = await renderHook(() => usePageUp({ atMost: 450 }));
      await act(() => jest.advanceTimersByTime(449));
      expect(result.current).toBe(false);
      await act(() => jest.advanceTimersByTime(1));
      expect(result.current).toBe(true);
    } finally {
      jest.useRealTimers();
    }
  });
});
