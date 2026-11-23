/** A piece of JSON in prose: a quoted key, a `name:` before null or a bracket, or a bare null/true/false followed by a comma. */
const JSON_PIECE = /"\w+"\s*:|\b\w+:\s*(?:null|true|false|\[|\{)|\b(?:null|true|false)\s*[,}\]]/i;
/** Letters from scripts a reader never sees here: Cyrillic, Hebrew, Arabic, Japanese, Chinese, Korean. */
const OTHER_SCRIPT = /[Ѐ-ӿ֐-ۿ぀-ヿ㐀-鿿가-힯]/;
/** How a finished paragraph ends: a stop, question or exclamation mark, or an ellipsis, perhaps inside a closing quote or bracket. */
const FINISHED = /[.?!…]["”’)\]]*$/;

/**
 * What's broken in a piece of written text, or null: a model can break its own
 * text, leaving JSON in it, stray characters, or a paragraph cut off mid-way.
 * Only a paragraph is held to ending a sentence: a label or starter has no stop.
 */
export function brokenTextProblem(text: string, options: { paragraph?: boolean } = {}): string | null {
  const trimmed = text.trim();
  if (JSON_PIECE.test(trimmed)) return "has a piece of JSON in it";
  if (OTHER_SCRIPT.test(trimmed)) return "has characters from another script in it";
  return options.paragraph && trimmed && !FINISHED.test(trimmed) ? "stops mid-sentence" : null;
}
