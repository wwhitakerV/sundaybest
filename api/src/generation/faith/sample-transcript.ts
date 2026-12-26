/** The most words of a transcript the faith check reads: enough to tell, cheap to ask. */
export const SAMPLE_WORDS = 2_500;

/**
 * What the faith check reads of a transcript: all of it when short, otherwise
 * its opening, middle and end, so a sermon framed by talk of something else
 * (or the reverse) is seen for what it is.
 */
export function sampleTranscript(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= SAMPLE_WORDS) return words.join(" ");
  const opening = Math.floor(SAMPLE_WORDS * 0.4);
  const part = Math.floor((SAMPLE_WORDS - opening) / 2);
  const middle = Math.floor(words.length / 2 - part / 2);
  return [
    words.slice(0, opening).join(" "),
    words.slice(middle, middle + part).join(" "),
    words.slice(words.length - part).join(" "),
  ].join(" … ");
}
