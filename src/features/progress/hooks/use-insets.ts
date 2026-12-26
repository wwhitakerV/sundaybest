import { useContext } from "react";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

/** The screen's safe area — none where there's no record of it (the film is a modal of its own). */
export function useInsets() {
  return useContext(SafeAreaInsetsContext) ?? { top: 0, bottom: 0, left: 0, right: 0 };
}
