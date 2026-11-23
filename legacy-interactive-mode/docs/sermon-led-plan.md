# The sermon as the experience: six interactive stages

## Context

The journey board, day band, zoom and pager stay. Inside each faculty, the reader used to read a
statement, read a question, and tap Done. We're rebuilding it around the sermon: **every day you
hear your own pastor, you respond, and the app remembers what you said.**

Phase 1 is built (uncommitted). The generator writes clips, See options, Do choices, a Speak
starter, a verse per stage and a day closing. The interactive prompt is now yours, in
`api/src/generation/prompts/formation.ts`: SundayBest's editorial voice plus the preacher's voice.
It's fed only the sermon's own words. The other steps' wording no longer reaches it.

**What changed (decided 2026-11-07).** Every stage follows one model:

> revisit → discover → participate → feedback → carry forward

All six stages advance one argument. For example: see the damage → hear why the preacher says it
happens → understand the biblical truth → do something → speak what you've learned → examine
your heart.

| Stage | The reader does | Feedback | Carries forward |
|---|---|---|---|
| **See** | Watches the clip, answers one personal question about what the preacher just said by picking the line that's true of them | That option's own feedback | Their answer opens Hear |
| **Hear** | Watches the clip, taps the preacher's 3–4 steps in order | The correct order, then the explanation | Their reconstruction |
| **Understand** | Taps one of 2–3 phrases in the verse | What that phrase means for them | The phrase they tapped |
| **Do** | Picks one of three actions, each shown with its how-to, then a time | None; the how-to is shown up front | Tomorrow's check-in, and the day's ending |
| **Speak** | Reads a short reflection, answers its question by finishing their sentence (private, optional) | None. It never leaves the phone | Their exact words |
| **Examine** | Considers one question, picks the first-person line for **Not yet / Beginning / Practicing** that fits | That position's own closing | The day's ending |

No score, no right answer, and no judging of spiritual maturity. Hear's order is the only thing
with a correct answer, and getting it wrong just shows how the preacher built it.

## Rules carried over (unchanged)
1. **Nothing blocks Done.** Every interaction can be skipped. A skipped answer just doesn't
   appear later.
2. **The day's ending asks once** for a commitment, with `Choose one` and `Not today`. The day
   completes either way. **Quick Check stays required** where it's turned on.
3. **Where answers live:**
   - On the phone only: See's tap, Hear's order, Understand's tap, Speak's sentence, Examine's
     position and Do's time.
   - On the server: the chosen action as the commitment, check-ins, and completion.
   - No typed text ever goes up.
4. **Verses always show in the reader's chosen translation.** Phrases are written and checked in
   BSB and KJV, the two translations the API bundles.
   - **BSB and KJV readers:** the phrases are found in their own translation and can be tapped.
   - **Readers of a licensed translation** (NIV, ESV, NLT, only when the licensed Bible gateway is
     configured): the phrase can't be located. They see the whole verse highlighted, with the
     phrase responses below it.
5. **Older plans keep today's pages.** Boards v1 and v2 don't get the new content.
6. **Clip endings:**
   - A clip runs about 2 seconds past its estimated end, longer on coarse-timed sermons.
   - When it ends, our poster returns with `Watch again` and `Keep watching`.
   - `Keep watching` continues in the in-app player.
   - No on-screen sermon quotes.

## Phase 1b: the generator writes the interactions

**New output fields** (`api/src/generation/stages/formation.ts`, `journey.ts`):
- **`argument`:** one line per stage, written **first** in the schema, so the model commits to
  the day's through-line before writing. It's stored on the day for the review page and never
  shown to readers.
- **Hear `steps`:** 3–4 items of `{text, line}`. `line` is the caption line number where the
  preacher makes that step. The correct order is the order of those lines.
  - The task gives the Hear clip's captions as numbered lines (the lines `write-moments.ts`
    already builds) instead of one string.
- **Understand `phrases`:** 2–3 items of `{phraseBSB, phraseKJV, relation, response}`.
  `relation` is one of `supports`, `qualifies` or `challenges`. These replace the single phrase
  pair on Understand.
- **Do `choices`:** become `{action, response}`.
- **Examine `scale`:** `{notYet, beginning, practicing}`, three distinct closings of 1–3
  sentences each.
- See is unchanged. Each option's response must lead into Hear's question. That's a prompt
  instruction, not a code check.

**Checks**, each with a test seen failing first, matching the existing `refuse`/`settle` pattern:

| Check | When it fails |
|---|---|
| `argument` has six lines | Retry |
| Hear: 3–4 steps, each `line` distinct and inside the Hear clip | Retry; on the last attempt, drop the steps (Hear keeps its explanation) |
| Understand: each phrase exact in its BSB/KJV verse text (reuse `stagePhrase`) | Retry; on the last attempt, drop the bad phrases. Under 2 left: whole verse plus one explanation |
| Do: each action has a response | Retry; on the last attempt, keep the action without a response |
| Examine: all three closings present and different | Retry, then fail the day |
| All new text passes `framingProblem` / `quoteProblem` (`cleaned`/`settle`) | Existing handling |

**Prompt:** the new fields need lines in your prompt's *Stage-specific fields* section. I'll draft
them and show you before saving. The rest of the prompt stays yours, word for word.

**Contracts:** mirrored in `src/core/api/contracts/journey.ts` and `BACKEND_SCHEMA.md`. All new
fields are nullable or default empty, so earlier plans still parse. The test-run sample plans from
Phase 1 don't fit the new Do shape. Remove them from `/dev/admin` before regenerating.

**Stage verse text:** the study day (`GET /v1/plans/:id/days/:n`) gains `stageVerses`: each stage
reference's verses in the reader's translation, through the existing `bible-provider`, honouring
`cacheAllowed`. The board reads the study day for the opened day. (This plan is the plan-mode
approval for these `src/core/api` changes.)

**Check:** a real run of your sermon, read in `/dev/admin`.

**Status (2026-11-07): built.**
- The interactions, contracts, stage verses and security fixes are in.
- Your prompt now covers every activity.
- Reasoning is set per step in `api/src/generation/reasoning.ts`.
- Run `a5fc59e2…` finished, but only on its third try. The final check before saving threw out two whole plans without saying why.

**Changed by Phase 1d:**
- Do actions get a how-to line in place of a response.
- Examine closings become 2–4 paragraphs.
- Understand's supports/qualifies/challenges tag is dropped.
- Do and Speak write their own questions.
- See, Understand, Do and Examine lose their intro.

The table above shows Phase 1b as it was built.

## Phase 1d: write every day in the shape of your example (planned 2026-11-07)

**Why:** you wrote a perfect Day 1 and Day 3. The generator has to produce that shape every
time, inside the six-stage experience. Your decisions:
- no intros;
- feedback forced into the example's shape;
- outside Scripture stays banned, as it is today;
- Speak writes its own question, as the example does.

**The shape**, measured from your example. The prompt gives the target in words, because models
follow word and sentence counts far better than character counts. The code rejects anything over
the character limit, set about 40% above your longest, so natural variation passes.

| Part | Prompt target (from your example) | Code limit |
|---|---|---|
| Every question (See, Understand, Do, Speak, Examine, Hear's reflection, tomorrow's) | One question, 5–12 words | 90 characters, one "?" |
| See option label | 1–3 words | 24 |
| See option line | First person, 4–8 words ("My confidence in being a good person.") | 60 |
| Each feedback paragraph | 1–2 sentences, 7–20 words | 150 |
| See feedback per option | 2–3 paragraphs: the truth about that choice → what it means for you → a command and its reason | 2–3 |
| Hear step | 8–14 words | 110 |
| Hear feedback | 2–5 paragraphs | 2–5 |
| Understand feedback per phrase | 3–4 paragraphs: what the text says or did → what it means for you → a command and its reason | 3–4 |
| Do question | Its own question ("Where will you humble yourself today?") | 90 |
| Do action | A command of 2–5 words, starting with a verb ("Serve someone privately.") | 40 |
| Do how-to | 1–2 sentences, 6–14 words | 110 |
| Speak | Its own question, then 3–5 paragraphs, then the starter | 3–5 |
| Examine position line | First person, starting with "I", 6–9 words | 70 |
| Examine closing per position | 2–4 paragraphs | 2–4 |
| Closing line | 12–20 words | 130 |

**What changes:**
1. **Format** (`api/src/generation/journey.ts`, `stages/formation.ts`, and the app's
   `src/core/api/contracts/journey.ts`):
   - Drop the intro `answer` on See, Understand, Do and Examine.
   - Drop Understand's `relation` tag (supports/qualifies/challenges). Each phrase keeps its
     words and its feedback.
   - See options gain a `line`.
   - Examine positions gain `lines` (`notYet`, `beginning`, `practicing`).
   - Do's question is written by the model, not the fixed one.
   - Do actions become `{action, howTo}`. The how-to is what shows with the action.
   - Speak's question is written by the model, not "What is this ___ saying to you?".
   - Hear has steps, feedback and its reflection question. Its instruction line is app copy.
   - Every feedback field becomes a list of short paragraphs, not one text.
   - Earlier plans still parse; new fields default empty.
2. **Checks**, each with a test shown failing first:
   - every limit in the table: a part over its limit is written again;
   - option and position lines first-person;
   - questions hold one question;
   - Do actions start with a verb (from a short list of plain verbs);
   - each option's feedback differs from the other options' feedback;
   - the banned voice patterns are written again: narrating ("is described", "the verse shows", "the sermon", "the preacher explains"), "not X, but Y", "rather than", "not merely", "the aim / the goal is", and "Choose an action / response".
3. **Prompt:**
   - In Six stages, See's block becomes: "SEE — RECOGNIZE. The reader watches a moment from the
     actual sermon. Ask one personal question about what the preacher just said. The reader
     answers by picking the line that's true of them."
   - Under Stage-specific fields, See's options gain `line`: what the reader is admitting, in
     their own voice, 4–8 words.
   - Do and Speak write their own questions; the fixed ones are removed.
   - Understand's relation line is removed.
   - The stage sections take the targets above.
   - Your example goes in as the shape and voice to follow, labeled "never reuse its words or
     its subjects".
   - The voice file stays yours.
   - I'll show you the changed lines before saving, as before.
4. **The review page** shows the new parts.

**Test on two sermons.** Your example comes from this sermon, so a run of it alone could just
copy the example. We run this sermon and one other, so the shape is shown to repeat without
copying.

**Check:**
- both runs, read in `/dev/admin`;
- how many parts were written again, and for what;
- whether each day reads like your example.

## Done earlier (2026-11-07): only the Phase 1b bug fix
You asked for just these two, tests first:
1. **Trim lists** to the contract's maximum in `mapFormation`
   (`api/src/generation/stages/formation.ts`): See options, Understand phrases and Do actions to
   3, Hear steps to 4.
2. **Name the failing fields** in the final check (`assemble` in
   `api/src/generation/pipeline.ts`). The error says which field paths failed: names only, never
   content.

**Status:** both are built. Five new tests failed first, and all 374 API tests now pass.

**A correction to the cause.** A fourth option, phrase or action was already rejected earlier,
when the AI's answer is read, so it couldn't have thrown out a whole plan. The real cause is
still unknown, and the named check will show it.

The next run on the same sermon (`94805a4d…`) passed the final check on its first try.

## Phase 1c: the masterplan writer (planned 2026-11-18, a trial beside today's single call)

### Why
Today one request writes a whole day: it reads the sermon, works out the day's argument, and writes about 40 pieces of text at once.
- It bends the day toward other parts of the sermon (v40's Day 3 pulled in tarot and sage from the next section).
- It picks verse ranges that are too long.
- On a long prompt it breaks its own text (v39).

The masterplan writer splits that work into three kinds of request. Each request has one job.

### The three requests

**1. Voice profile: one per sermon, standalone.**
- **Input:** the full transcript, as numbered blocks.
- **Output:** the voice profile, with these fields:
  - `summary`: 5–6 sentences of instructions to a writer.
  - `sentences`: `{rule, evidenceBlocks[]}`.
  - `address`: `{rule, evidenceBlocks[]}`.
  - `moves[]`: `{name, steps[], evidenceBlocks[]}`, at least 3.
  - `registers`: `asks`, `explains`, `warns`, `comforts` and `commands`, each `{rule, evidenceBlocks[], model}`.
  - `emphasis[]`: `{conviction, evidenceBlocks[]}`.
  - `vocabulary[]`: `{text, block}`, at most 3 words each.
  - `speechToText[]`: `{spoken, write}`.
  - `replacements[]`: `{insteadOf, write, evidenceBlock}`, at least 3.
- **Reasoning:** high.
- **Timing:** runs alongside the outline step, since it needs only the transcript, so it adds no wait.
- **Saving:** stored per sermon and prompt version in a new `sermon_voice_profiles` table (api only, with a migration). Every plan of that sermon reuses it, like `sermon_inventories`.
- **Code checks** (a failure sends it back with the reason):
  - every evidence block exists;
  - every vocabulary item is in its block, word for word, and is 3 words or fewer;
  - no `model` sentence copies the transcript (`quoteProblem`);
  - every register is filled, with enough moves and replacements.
- **Prompt:** its own file you edit, `prompts/voice-profile.ts`. The draft is the one shown in chat on 2026-11-18: rules a writer can apply, not adjectives; every rule backed by blocks; spoken habits turned into writing; corrections written as replacements.

**2. Masterplan: one per day, standalone.**
- All days run at the same time, after their clips and passages are ready.
- The link from one day to the next comes from the outline, through code.
- One request per day, not one for the whole plan: each answer stays small, and a failure redoes one day.
- **Input:**
  - the day's points (id, statement, kind, block);
  - the day's own transcript blocks;
  - See's captions and Hear's numbered lines;
  - the day's passages in BSB and KJV;
  - the first point of the next day.
- **Output (facts only, never shown to readers):**
  - `centralTeaching`;
  - `argument[]`: `{pointId, statement, block}`, in the preacher's order;
  - `stages`:
    - `see`: `{pointId, sourceBlocks[], verse, highlightBSB, highlightKJV, situations[3]{situation, block}}`;
    - `hear`: `{verse, steps[3–4]{line, whatIsSaid}, reflectionFocus{statement, block}}`;
    - `understand`: `{verse, phrases[2–3]{phraseBSB, phraseKJV, howSermonUsesIt, block}}`;
    - `do`: `{verse, actions[3]{action, block}}`;
    - `speak`: `{verse, conviction{statement, block}}`;
    - `examine`: `{verse, practice{statement, block}}`;
  - `closing`: `{truth{statement, block}}`.
- **Reasoning:** high.
- **Code checks:**
  - every point and block belongs to today, which enforces the day's limits rather than asking for them;
  - verses are 1–3 verses inside the day's passages (`placeVerse`);
  - phrases are word for word in their verse (`stagePhrase`);
  - Hear lines are in the clip, in order;
  - situations and actions are all different.
- **Prompt:** its own file, `prompts/masterplan.ts`, built from your LEARNING EXPERIENCE, CONTINUITY and DAY BOUNDARIES sections. I'll show the draft before it runs.

**3. Stage writers: six per day, plus one small closing request, all at the same time.**
- **Each request gets:**
  - **System message:** the fixed prompt for that stage, from your single prompt: SOURCE RULES, the stage's section, its template part and its example part.
  - **User message, as JSON:**
    - the voice profile;
    - the day's `centralTeaching` and `argument`;
    - its own stage facts, with the real block text and verse text filled in by code;
    - `before` and `after` facts built by code from the neighbouring stages.

    It never gets the full transcript, so it can't reach into other days.
- **Each writes only its own fields.** Bindings come from the masterplan, so the writer can't change them:
  - code sets Hear's lines;
  - code attaches Understand's phrases;
  - code sets every stage's verse.
- **Reasoning:** medium, to tune after the first runs.
- **Prompts:** all six stage prompts, plus the closing, in one file you edit, `prompts/interactive-stages.ts`.
- **Code checks:**
  - the checks that exist today, split by stage (question, paragraphs, first person, "I", verb, quote and outside Scripture);
  - a **new broken-text check**: no JSON pieces, no paragraph ending mid-sentence, no stray non-Latin characters. It applies to the single writer too.
- **A failed stage reruns alone.**

**4. Assembly.** Code builds today's `FormationContent` from the pieces. The `argument` comes from the masterplan's stage facts. Contracts, storage and the app don't change.

### Switch and comparison
- A constant, `INTERACTIVE_WRITER: "single" | "masterplan"`, in the formation pipeline.
- The masterplan writer records its own prompt version (`…-masterplan`), so the two never reuse each other's plans.
- `/dev/admin` shows each day's voice profile and masterplan beside the output, so you can judge the facts as well as the writing.
- Run both writers on this sermon and the Lakepointe sermon, and compare:
  - problems noted;
  - broken text;
  - one-paragraph feedback;
  - yes/no questions;
  - time and cost (from `generation_attempts`);
  - your read.
- You choose which stays.

### Cost and time (estimates)
- **Calls per 7-day plan:** 1 voice + 7 masterplans + 49 stage and closing requests, against 7 today.
- **Cost:** stage requests are small and carry no transcript. On Luna, I'd expect about $0.25–$0.40 per plan.
- **Time per day:** about 40 seconds for the masterplan plus 10–15 seconds for the stages running together. Days run side by side, so the plan's total time should stay close to today's.
- **Request limit:** a cap of about 8 requests at a time in the step runner, so 49 requests don't all hit OpenAI at once.

### Tests, written first and shown failing
- the voice profile checks, and the reuse per sermon and version;
- the masterplan checks: points and blocks from today only, verse length, Hear lines and order, phrases, everything distinct;
- building each stage's input: block text and verse text filled in by code, and the before/after facts;
- stage writers can't change bindings: lines, phrases and verses come from the masterplan;
- the broken-text check;
- assembly matches the `FormationContent` schema;
- a failed stage reruns alone;
- the switch picks the writer, and the two never reuse each other's plans.

### Not changing
- `src/core/api`;
- the app;
- contracts;
- the outline, clip and Read steps.

The voice profile is server-side only. It's derived from the public sermon, gets a line in `docs/privacy/data-inventory.md`, and is never sent to the app.

## Phase 2: shared pieces, then See on your phone

**Shared pieces, built once:**
- **Pages that take taps.** In `FacultyExperience.tsx`, the page area becomes `box-none` and its
  controls become pressable. The board's pan in `JourneyBoard.tsx` (`Gesture.Race(pan, tap)`)
  gets a movement threshold, so a tap reaches the control and a drag still scrolls the pages.
  This is the riskiest gesture work.
- **Beats.**
  - New pure `src/features/plans/logic/stage-beats.ts` turns `entry.stage` plus the reader's
    answers into an ordered list of beats: clip, options, response, order, verse-tap, actions,
    when, sentence, recall, scale, closing.
  - Each beat is one page stop, so `insideEnd` and page counts come from the beats.
  - Entries with no stage keep `facultyBlocks` text pages unchanged.
- **Stage answers on the phone.**
  - New `src/core/storage/stage-answers.ts`, keyed by plan, day and faculty.
  - Migration v13 in `device-migrations.ts`, added to `READER_TABLES` in `device-wipe.ts`, and
    plan reset.
  - Kept apart from `reflection_answers`, so Your Words counts don't change.
- **Player.**
  - New `src/core/video/SermonMoment.tsx`: `react-native-webview`, installed with
    `npx expo install`, which works in Expo Go.
  - YouTube's privacy-enhanced domain, start and end seconds, `baseUrl` set so the Referer works,
    and the player loads only when pressed.
  - Our poster (from `SermonClipCard`) returns at the end. Embedding blocked (101/150) shows
    `Watch on YouTube`.
  - New ADR plus an entry in the privacy inventory.
- **Reused UI:** `AnswerRow`/`RadioMark` for choices, `Span` for verse phrases, `Reveal`/`Swap` for
  responses, and typography only through `src/ui/typography`.

**See:** clip, then the question, then three options, each a label and its first-person line,
then the chosen option's feedback.

**Check:** you use See on real content in Expo Go and decide whether to continue. **This is the real
go/no-go.**

## Phase 3: the other five, one at a time, each checked on your phone
- **Hear:** clip, then steps shown shuffled (never already in order), tap-in-order with numbers
  appearing, then the correct order plus the explanation.
  Pure `order-check.ts`: a deterministic shuffle and a correctness check.
- **Understand:** the question, then the verse in the reader's translation with 2–3 tappable
  phrases, then the tapped phrase's feedback. Licensed translations get the whole-verse fallback.
- **Do:** its own question, then three actions, each shown with its how-to. Then the time
  (`Right now`, `Later today`, `Tonight`).
- **Speak:** its own question, the short reflection, then the starter in a `TextBox`.
  - The pager has no keyboard handling yet. Use `useKeyboardLift`, so the page lifts above the
    keyboard.
  - Saved to the phone only.
- **Examine:** the question, the three positions, each with its first-person line, then the
  closing for the one they pick.

## Phase 4: the day's rhythm (unchanged)
- **Server:** commitment (Do's action), check-in, and **interactive day completion**, including
  offline replay.
  - Today `completeDay` (`api/src/services/study-service.ts:193`) needs the four Reader steps, so
    interactive-only readers can never complete a day.
- **App:** the check-in on the next day's See, the ending page (line to remember, their sentence,
  their action, tomorrow's question), earlier words returning, and Plan Complete.
- Remove "keep your streak going".

## Phase 5: real people
5–8 churchgoers using their own pastor's sermon. Do they come back on their own on Days 2 and 3?
This is yours to arrange.

## Verification
- **Tests now, written first and shown failing.** These cover code that protects readers or their
  data:
  - every row of the checks table
  - old plans and caches still parsing
  - stage-answers storage and wipe
  - interactive completion and the locked-day gap in Phase 4
- **Tests owed, at your call (2026-11-07).** Write these once the screens settle; they're noted in
  the open items so they aren't lost:
  - screen tests, as with the journey's earlier ones
  - `stage-beats`
  - `order-check`
  - the scale-to-closing mapping
- **Gates:** API tests and build, app typecheck and lint, and `security-reviewer` after the
  `src/core/api`, WebView and storage changes.
- **On your phone in Expo Go (no simulator):**
  - taps and scrolling don't fight
  - clips start and stop at the right second
  - a blocked video, no connection, and a sermon with no timing
  - skipping everything still finishes a day
  - answers survive a restart
  - an older plan looks unchanged
- Nothing is committed.
