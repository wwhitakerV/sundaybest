import { useTheme } from "@/theme";
import { ThemedText, type TypographyProps } from "./ThemedText";

export type DisplayTitleProps = TypographyProps & {
  /**
   * `hero`: the hero sentence, set close. `page`: a page's own title at that
   * size, set looser. `film`, `filmLine` and `filmStory`: "What you
   * covered"'s largest words, its short lines and its story, drawn at their
   * own size whatever the reader's text size, so a scene never reflows.
   */
  variant?: "hero" | "page" | "film" | "filmLine" | "filmStory";
};

/** The hero sentence, in the display face at its largest — or a page's title at that size. */
export function DisplayTitle({ variant = "hero", ...props }: DisplayTitleProps) {
  const { typography } = useTheme();
  const type = {
    hero: typography.display,
    page: typography.displayPage,
    film: typography.filmHero,
    filmLine: typography.filmLine,
    filmStory: typography.filmStory,
  }[variant];
  const fixed = variant === "film" || variant === "filmLine" || variant === "filmStory";
  return <ThemedText type={type} fixed={fixed} {...props} />;
}
