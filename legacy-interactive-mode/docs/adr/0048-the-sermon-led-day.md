# ADR 0048 — The sermon-led day

- **Status:** Accepted. Generator and contracts built; the stage screens follow
- **Date:** 2026-11-03
- **Deciders:** @wwhitakerv
- **Amends:** ADR 0047 (what a faculty holds inside)

## Context

The journey moved well, but a faculty was read a statement, read a question, tap
Done. Nobody took part, and the sermon itself was absent. The journey stays; what's
inside it is rebuilt around the sermon: every day you hear your own pastor, you
respond, and the app remembers what you said.

## Decision

**Each faculty carries a stage**, beside its question and answer:

- See and Hear: a clip, as times into the video, with what to listen for.
- See: up to three options to tap, each with its own pre-written response.
- Do: up to three choices, which replace a commitment on every faculty.
- Speak: the opening words of the reader's sentence.
- Every stage: one to three verses of the day's own passages, with the words they
  rest on in each translation that has them exactly. This takes in
  `docs/ScripturePlan.md`.

Each day also has a `closing`: one line to remember, and tomorrow's question.

**Clips are judged by the model, not by rules.** Rules such as "ends in a full stop"
failed on real sermons, because a preacher's full stop isn't the end of a thought.
So the part of the sermon a day carries becomes numbered, timed sentences; the model
picks each clip by line; and a second call edits the cut as a film editor would.
Code holds only the length (30–90 seconds), the overlap, and how far the editor may
move a pick, since an unlimited editor cut the heart out of a clip. Captions with no
punctuation have their sentences marked by the model first, by word number, so no
word changes.

**Times are estimates, and the design allows for it.** Supadata times whole segments:
usually 4–6 seconds, but one sermon came back at about 35. A word's time is its share
of its segment, anchored on the next segment's start because caption durations
overlap. Clips run a few seconds past their estimated end, longer on coarse sermons,
and the reader can keep watching.

**Fail closed on the sermon's words.** A clip's captions reach the writing step but
never a reader. Text that still copies the sermon on the last attempt is dropped, or
fails the step when it's required: taking out quotation marks can't cure a copied run.

## Consequences

- Older plans parse unchanged, with a null `stage` and `closing`, and keep today's
  pages. A new plan is needed to see any of this.
- Each day costs two more model calls, three for a sermon with no punctuation.
- No word of the transcript is shown as text, and video is the only way to hear the
  sermon. Its privacy impact is recorded when the player is built.
- Captions stay in `generation_steps` after a failed generation until the row goes.
  They're never exposed, and the worker already holds the full transcript.
