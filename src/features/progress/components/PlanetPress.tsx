import type { ReactNode } from "react";
import { Pressable } from "react-native";

type Props = {
  /** The planet's room's: its press is `${testID}-press`. */
  testID: string;
  /** What a tap on it does; none, and it's just the planet. */
  onPress: (() => void) | undefined;
  children: ReactNode;
};

/**
 * A planet, tapped where its page asks it to be (Progress's, opening its
 * film): hidden from VoiceOver, which has the page's button for it.
 * Elsewhere it's just the planet. A page asks for it always or never, so the
 * planet in it is never made afresh.
 */
export function PlanetPress({ testID, onPress, children }: Props) {
  if (!onPress) return children;
  return (
    <Pressable
      testID={`${testID}-press`}
      onPress={onPress}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {children}
    </Pressable>
  );
}
