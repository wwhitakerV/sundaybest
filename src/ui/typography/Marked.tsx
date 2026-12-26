import type { MatchPart } from "@/utils/search/splitMatches";
import { Span } from "./Span";

/** A line's runs, inside a typography component: the words searched in ink and medium, the rest as the line is. */
export function Marked({ parts }: { parts: readonly MatchPart[] }) {
  return parts.map((part, at) => (
    <Span key={`${at}:${part.text}`} {...(part.match && { match: true, tone: "text" as const })}>
      {part.text}
    </Span>
  ));
}
