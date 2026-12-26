import { useId } from "react";
import { StyleSheet } from "react-native";
import type { LucideIcon } from "lucide-react-native";

import { space } from "@/theme";
import { FieldFrame } from "@/ui/atoms/FieldFrame";
import { TextField } from "@/ui/typography/TextField";
import { KeyboardDone } from "./KeyboardDone";

export type InputFieldProps = {
  value: string;
  onChangeText: (value: string) => void;
  /** What it says while empty. */
  placeholder: string;
  /** What it asks for, for VoiceOver. */
  accessibilityLabel: string;
  /** The quiet mark it leads with. */
  icon?: LucideIcon;
  keyboardType?: "default" | "email-address" | "url";
  autoCapitalize?: "none" | "sentences" | "words";
  autoCorrect?: boolean;
  returnKeyType?: "done" | "next" | "go";
  textContentType?: "URL" | "emailAddress" | "name" | "organizationName";
  maxLength?: number;
  /** On the keyboard's return key. */
  onSubmit?: () => void;
  /** The keyboard's Done (`KeyboardDone`): off where the field's own bar on the keys closes it. */
  done?: boolean;
  /** The input's; its frame is `${testID}-field`. */
  testID: string;
};

/**
 * A one-line field: the shared field frame — the search bar's pill, edge and
 * icon — with words typed in it.
 */
export function InputField({
  value,
  onChangeText,
  placeholder,
  accessibilityLabel,
  icon,
  keyboardType = "default",
  autoCapitalize = "sentences",
  autoCorrect,
  returnKeyType,
  textContentType,
  maxLength,
  onSubmit,
  done = true,
  testID,
}: InputFieldProps) {
  const doneId = useId();

  return (
    <FieldFrame testID={`${testID}-field`} {...(icon && { icon })}>
      <TextField
        testID={testID}
        {...(done && { inputAccessoryViewID: doneId })}
        accessibilityLabel={accessibilityLabel}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTone="supporting"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect ?? keyboardType === "default"}
        {...(returnKeyType && { returnKeyType })}
        {...(textContentType && { textContentType })}
        {...(maxLength !== undefined && { maxLength })}
        {...(onSubmit && { onSubmitEditing: onSubmit })}
        style={styles.input}
      />
      {done && <KeyboardDone nativeID={doneId} />}
    </FieldFrame>
  );
}

const styles = StyleSheet.create({
  // Room above and below its words, so a field grown by large text keeps its breathing room.
  input: { flex: 1, paddingVertical: space[12] },
});
