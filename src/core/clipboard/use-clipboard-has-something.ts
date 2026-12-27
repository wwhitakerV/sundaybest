import { useEffect, useState } from "react";
import { AppState } from "react-native";
import * as Clipboard from "expo-clipboard";

/** Whether anything is copied — text or a link — asked without reading it, so iOS shows no paste prompt. */
async function hasSomething(): Promise<boolean> {
  try {
    const [text, url] = await Promise.all([Clipboard.hasStringAsync(), Clipboard.hasUrlAsync()]);
    return text || url;
  } catch {
    return false;
  }
}

/**
 * Whether there's anything on the clipboard to paste, kept current: asked
 * at once, again each time the app comes back to the front (a link copied in
 * YouTube), and whenever the clipboard changes. Never what it is: that's
 * read only when the reader taps Paste (`readClipboardText`).
 */
export function useClipboardHasSomething(): boolean {
  const [has, setHas] = useState(false);

  useEffect(() => {
    let live = true;
    const ask = () => {
      void hasSomething().then((next) => {
        if (live) setHas(next);
      });
    };
    ask();
    const foreground = AppState.addEventListener("change", (state) => {
      if (state === "active") ask();
    });
    const changes = Clipboard.addClipboardListener(ask);
    return () => {
      live = false;
      foreground.remove();
      changes.remove();
    };
  }, []);

  return has;
}
