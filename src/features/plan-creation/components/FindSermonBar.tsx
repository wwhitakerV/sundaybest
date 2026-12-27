import { Keyboard } from "react-native";
import { X } from "lucide-react-native";

import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { SearchField } from "@/ui/molecules/SearchField";
import { KeyboardDock } from "@/ui/organisms/KeyboardDock";
import type { useNewPlanFlow } from "../hooks/use-new-plan-flow";
import { FieldPasteButton, PASTE_INSET } from "./FieldPasteButton";
import { LinkNotice } from "./LinkNotice";

export type FindSermonBarProps = {
  flow: ReturnType<typeof useNewPlanFlow>;
  /** The keyboard's up: an X beside the field puts it away. */
  typing: boolean;
};

/**
 * New Plan's search, resting where the tab bar does and riding the keyboard:
 * one field that searches or takes a YouTube link, Paste in it while it's
 * empty and something's copied. The X puts the keyboard away and keeps the words; the field's own
 * clear empties it. What a link has to say floats just above.
 */
export function FindSermonBar({ flow, typing }: FindSermonBarProps) {
  const { link } = flow;

  return (
    <KeyboardDock
      testID="find-sermon-bar"
      typing={typing}
      aside={
        <HeaderIconButton
          testID="find-sermon-keyboard-close"
          icon={X}
          accessibilityLabel="Hide keyboard"
          raised
          onPress={() => Keyboard.dismiss()}
        />
      }
      {...(link &&
        link.status !== "idle" && {
          notice: <LinkNotice status={link} onRetry={flow.retryLink} />,
        })}
    >
      <SearchField
        testID="find-sermon-input"
        value={flow.state.query}
        onChange={flow.changeQuery}
        onSubmit={flow.submitSearch}
        placeholder="Search or paste a YouTube link"
        accessibilityLabel="Search sermons or paste a YouTube link"
        invalid={link?.status === "failed"}
        // Paste, only while something's copied: nothing to paste, nothing to press.
        {...(flow.canPaste && {
          emptyEnd: (
            <FieldPasteButton
              testID="find-sermon-input-paste-button"
              onPress={() => void flow.paste()}
            />
          ),
          emptyEndInset: PASTE_INSET,
        })}
        // The X beside it puts the keyboard away: no Done over the keys.
        done={false}
        raised
        fills
      />
    </KeyboardDock>
  );
}
