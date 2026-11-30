// RNTL's own renderHook: this hook needs no providers.
import type { SkImage } from "@shopify/react-native-skia";
import { renderHook } from "@testing-library/react-native";

import { useKeptImage } from "@/features/progress/hooks/use-kept-image";

/** What each load asked for, and the image it gives back: one new image per source asked. */
const mockAsked: unknown[] = [];
jest.mock("@shopify/react-native-skia", () => ({
  useImage: (source: unknown) => {
    mockAsked.push(source);
    if (source === null) return null;
    return mockImageFor(source);
  },
}));
const made = new Map<unknown, SkImage & { dispose: jest.Mock }>();
function mockImageFor(source: unknown) {
  const found = made.get(source);
  if (found) return found;
  const image = { dispose: jest.fn() } as unknown as SkImage & { dispose: jest.Mock };
  made.set(source, image);
  return image;
}

const CROSS = 7;

beforeEach(() => {
  mockAsked.length = 0;
  made.clear();
});

describe("useKeptImage", () => {
  it("loads nothing while it isn't wanted", async () => {
    const { result } = await renderHook(() => useKeptImage("cross-none", null));
    expect(result.current).toBeNull();
    expect(mockAsked.every((source) => source === null)).toBe(true);
  });

  it("gives back the image once it's loaded", async () => {
    const { result } = await renderHook(() => useKeptImage("cross-first", CROSS));
    expect(result.current).toBe(made.get(CROSS));
  });

  it("never loads it again for a later planet: the one copy is kept", async () => {
    const { result: first, unmount } = await renderHook(() => useKeptImage("cross-again", CROSS));
    await unmount();
    mockAsked.length = 0;

    const { result: later } = await renderHook(() => useKeptImage("cross-again", CROSS));

    expect(later.current).toBe(first.current);
    expect(mockAsked.every((source) => source === null)).toBe(true);
  });

  it("keeps it when its planet goes, for the next to share", async () => {
    const { result, unmount } = await renderHook(() => useKeptImage("cross-kept", CROSS));
    await unmount();
    expect((result.current as unknown as { dispose: jest.Mock }).dispose).not.toHaveBeenCalled();
  });
});
