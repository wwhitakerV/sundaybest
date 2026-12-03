import { useTheme } from "@/theme";
import { ThemedText, type TypographyProps } from "./ThemedText";

export type DisplayTitleProps = TypographyProps & {
  /** `hero`: the hero sentence, set close. `page`: a page's own title at that size, set looser. */
  variant?: "hero" | "page";
};

/** The hero sentence, in the display face at its largest — or a page's title at that size. */
export function DisplayTitle({ variant = "hero", ...props }: DisplayTitleProps) {
  const { typography } = useTheme();
  return (
    <ThemedText
      type={variant === "page" ? typography.displayPage : typography.display}
      {...props}
    />
  );
}
