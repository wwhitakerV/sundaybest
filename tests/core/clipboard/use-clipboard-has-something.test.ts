import { AppState } from "react-native";
import * as Clipboard from "expo-clipboard";
import { act, renderHook, waitFor } from "@tests/helpers/render";

import { useClipboardHasSomething } from "@/core/clipboard/use-clipboard-has-something";

jest.mock("expo-clipboard", () => ({
  hasStringAsync: jest.fn(),
  hasUrlAsync: jest.fn(),
  getStringAsync: jest.fn(),
  addClipboardListener: jest.fn(() => ({ remove: jest.fn() })),
}));

/** What's on the clipboard, as iOS answers without reading it. */
function copied(text: boolean, url = false) {
  jest.mocked(Clipboard.hasStringAsync).mockResolvedValue(text);
  jest.mocked(Clipboard.hasUrlAsync).mockResolvedValue(url);
}

describe("useClipboardHasSomething", () => {
  const addListener = jest.spyOn(AppState, "addEventListener");
  beforeEach(() => addListener.mockClear());

  /** The app coming back to the front, as iOS tells every listener. */
  const comesToFront = () =>
    act(() => {
      for (const [event, listener] of addListener.mock.calls) {
        if (event === "change") listener("active");
      }
    });

  it("says so when text or a link is copied, never reading what it is", async () => {
    copied(false, true);
    const { result } = await renderHook(() => useClipboardHasSomething());

    await waitFor(() => expect(result.current).toBe(true));
    expect(Clipboard.getStringAsync).not.toHaveBeenCalled();
  });

  it("says no when nothing is, or the clipboard can't be asked", async () => {
    copied(false);
    const { result } = await renderHook(() => useClipboardHasSomething());
    await act(() => Promise.resolve());
    expect(result.current).toBe(false);

    jest.mocked(Clipboard.hasStringAsync).mockRejectedValue(new Error("no"));
    const view = await renderHook(() => useClipboardHasSomething());
    await act(() => Promise.resolve());
    expect(view.result.current).toBe(false);
  });

  it("asks again as the app comes back to the front: a link copied in YouTube", async () => {
    copied(false);
    const { result } = await renderHook(() => useClipboardHasSomething());
    await act(() => Promise.resolve());

    copied(true);
    await comesToFront();

    await waitFor(() => expect(result.current).toBe(true));
  });

  it("asks again when the clipboard changes", async () => {
    copied(false);
    const { result } = await renderHook(() => useClipboardHasSomething());
    await act(() => Promise.resolve());

    copied(true);
    const onChange = jest.mocked(Clipboard.addClipboardListener).mock.calls.at(-1)?.[0];
    await act(() => onChange?.({ contentTypes: [] }));

    await waitFor(() => expect(result.current).toBe(true));
  });
});
