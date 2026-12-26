import { useId, type ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { CircleX, Search } from "lucide-react-native";

import { controlHeight, space, useTheme } from "@/theme";
import { FieldFrame } from "@/ui/atoms/FieldFrame";
import { TextField } from "@/ui/typography/TextField";
import { KeyboardDone } from "./KeyboardDone";

/** The clear: iOS's, small and filled. */
const CLEAR = 19;

export type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** What it searches, for VoiceOver ("Search your plans"). */
  accessibilityLabel: string;
  /** Open with the keyboard up: a search the reader came to type in. */
  autoFocus?: boolean;
  /** On the keyboard's Search key. */
  onSubmit?: () => void;
  /** The field let go — the keyboard put away. */
  onBlur?: () => void;
  /** A button at its end while it's empty, its clear's place once something's typed (New Plan's Paste). */
  emptyEnd?: ReactNode;
  /** From its end to that button. */
  emptyEndInset?: number;
  /** What's in it can't be used: its edge goes amber. */
  invalid?: boolean;
  /** Floating over the keyboard: white, lifted by a soft shadow — beside a `raised` close. */
  raised?: boolean;
  /** As tall as what holds it (`KeyboardDock`). */
  fills?: boolean;
  /** The keyboard's Done (`KeyboardDone`): off where the field's own bar on the keys closes it. */
  done?: boolean;
  /** The input's; its frame is `${testID}-field`, its clear `${testID}-clear`. */
  testID: string;
};

/**
 * A search field: the shared field frame with a magnifier, its placeholder in
 * the supporting grey, and a small grey-filled clear once something's typed.
 * `raised`, it floats white on a soft shadow.
 */
export function SearchField({
  value,
  onChange,
  placeholder,
  accessibilityLabel,
  autoFocus = false,
  onSubmit,
  onBlur,
  emptyEnd,
  emptyEndInset,
  invalid = false,
  raised = false,
  fills = false,
  done = true,
  testID,
}: SearchFieldProps) {
  const theme = useTheme();
  const doneId = useId();
  const holdingEnd = emptyEnd !== undefined && value.length === 0;

  return (
    <FieldFrame
      testID={`${testID}-field`}
      icon={Search}
      raised={raised}
      fills={fills}
      invalid={invalid}
      // Raised (the search on the keyboard), the clear sits closer to the end.
      endInset={
        holdingEnd && emptyEndInset !== undefined ? emptyEndInset : raised ? space[14] : space[16]
      }
    >
      <TextField
        testID={testID}
        {...(done && { inputAccessoryViewID: doneId })}
        accessibilityLabel={accessibilityLabel}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTone="supporting"
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        {...(onSubmit && { onSubmitEditing: onSubmit })}
        {...(onBlur && { onBlur })}
        style={styles.input}
      />
      {done && <KeyboardDone nativeID={doneId} />}
      {holdingEnd && emptyEnd}
      {value.length > 0 && (
        <Pressable
          testID={`${testID}-clear`}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={(controlHeight.hitTarget - CLEAR) / 2}
          onPress={() => onChange("")}
        >
          {/* A grey disc with the X cut out of it in the field's own colour. */}
          <CircleX
            size={CLEAR}
            fill={theme.colors.textMuted}
            color={raised ? theme.colors.background : theme.colors.surface}
            strokeWidth={theme.icon.strokeWidth}
          />
        </Pressable>
      )}
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  // Room above and below its words, so a field grown by large text keeps its breathing room.
  input: { flex: 1, paddingVertical: space[12] },
});
