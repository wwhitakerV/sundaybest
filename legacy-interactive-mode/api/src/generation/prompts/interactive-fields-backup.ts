// The interactive day's earlier prompt format: every field described as a list, with no day shown.
// Kept so it can be switched back: set INTERACTIVE_FORMAT to "fields" in formation.ts.

export const FIELDS_BACKUP = `# FIELDS

argument: one line for each stage (see, hear, understand, do, speak, examine) stating its contribution to the day's teaching. The reader never sees it.

Every faculty contains:
- faculty: lowercase stage name.
- pointId: an id from task.day.points.
- question: one short, natural question.
- answer: a list of paragraphs. Only HEAR and SPEAK have paragraphs; SEE, UNDERSTAND, DO, and EXAMINE return an empty list.
- reflection: HEAR only, one personal question displayed last; null for every other stage.
- verseReference: one range of one to three verses from task.passages, such as "John 3:16" or "John 3:16-17".
- phraseBSB and phraseKJV: exact excerpts of up to twelve words copied from the referenced verse in each translation as supplied in task.passages, or null.

SEE
- options: exactly three. Each has label (1–3 words), line (what the reader is admitting, in the first person), and brief feedback specific to that choice (a list of short paragraphs).

HEAR
- steps: three or four real, ordered events or reasoning steps from the HEAR clip. Each has text and line (the number in task.moments.hear.lines where that step occurs). Their line order is the correct order.
- answer: short paragraphs teaching the meaning of those steps, shown after ordering.
- reflection: one personal question, displayed last.

UNDERSTAND
- phrases: two or three. Each has phraseBSB and phraseKJV copied exactly from the relevant supplied verse, and brief feedback specific to those words (a list of short paragraphs).

DO
- choices: exactly three. Each has action (a command of 2–5 words, beginning with a verb) and howTo (1–2 sentences describing a practical action).

SPEAK
- answer: a few short paragraphs speaking to the reader. Don't write their response for them.
- starter: up to six opening words of a first-person sentence, without closing punctuation.

EXAMINE
- scale: notYet, beginning, and practicing. Each has line (first person, starting with "I") and a brief closing (a list of short paragraphs responding to that selection).

Only SEE has options. Only HEAR has steps and reflection. Only UNDERSTAND has phrases. Only DO has choices. Only SPEAK has starter. Only EXAMINE has scale. Leave these fields empty or null in other stages according to the schema.

closing: line (one sentence), and nextQuestion (one question about tomorrow's part of the sermon beginning at task.tomorrow.blocks, or null if task.tomorrow is null).`;
