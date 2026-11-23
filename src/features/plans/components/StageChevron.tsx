import { ChevronRight } from "lucide-react-native";

import { iconSize, useTheme } from "@/theme";

/**
 * How far short of its box's right the chevron's tip is drawn: Lucide's
 * chevron ends at about 16.8 of its 24 (its tip at 15, plus the firm stroke's
 * half), so a stage's dots can end exactly over the tip.
 */
export const STAGE_CHEVRON_TIP_INSET = Math.round((iconSize.chevron * (24 - 16.8)) / 24);

/** The muted chevron at a stage's line's end: it says the stage opens. */
export function StageChevron() {
  const theme = useTheme();
  return (
    <ChevronRight
      size={iconSize.chevron}
      color={theme.colors.textMuted}
      strokeWidth={theme.icon.strokeWidthStrong}
    />
  );
}
