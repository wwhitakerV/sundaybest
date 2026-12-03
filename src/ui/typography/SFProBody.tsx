import { useTheme, type Theme } from "@/theme";
import { ThemedText, type TypographyProps } from "./ThemedText";

export type SFProBodyVariant =
  | "body"
  | "bodyLoose"
  | "bodyStrong"
  | "listItem"
  | "label"
  | "reading"
  | "detail"
  | "rowDetail"
  | "rowDetailStrong"
  | "result"
  | "letter";

export type SFProBodyProps = TypographyProps & { variant?: SFProBodyVariant };

function typeFor(typography: Theme["typography"], variant: SFProBodyVariant) {
  switch (variant) {
    case "body":
      return typography.body;
    case "bodyLoose":
      return typography.bodyLoose;
    case "bodyStrong":
      return typography.bodyStrong;
    case "listItem":
      return typography.listItem;
    case "label":
      return typography.label;
    case "reading":
      return typography.reading;
    case "detail":
      return typography.cardDetail;
    case "rowDetail":
      return typography.rowDetail;
    case "rowDetailStrong":
      return typography.rowDetailStrong;
    case "result":
      return typography.resultTitle;
    case "letter":
      return typography.dayLetter;
  }
}

/** Running text in the interface face, Söhne: body, list items, labels, supporting detail — and `reading`, long-form teaching, in Tiempos Text. */
export function SFProBody({ variant = "body", ...props }: SFProBodyProps) {
  const { typography } = useTheme();
  return <ThemedText type={typeFor(typography, variant)} {...props} />;
}
