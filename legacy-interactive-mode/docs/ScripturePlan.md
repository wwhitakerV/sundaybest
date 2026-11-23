# Scripture on every faculty, with the verse it focuses on highlighted

> **Merged 2026-11-03** into the sermon-led day (ADR 0048). The generator and its checks
> are built, simplified because the API serves only the BSB and KJV. The verse text and
> the card arrive with the stage screens.

## Context

Faculties have no Scripture of their own today. A faculty holds a question, answer
and commitment, and only the day holds passages. You want every faculty to show real
verse text, even if another faculty shares the passage, with the exact part it
focuses on marked so it's more than display text.

Only Scripture the sermon names may appear, so faculties draw from their day's own
passages. Repeats are fine, with different verses or a different focus.

## What the reader sees

> **Updated 2026-11-02:** faculties no longer open in a sheet on the journey (ADR 0047). The
> Scripture card below now belongs in the faculty experience as its own centred page after the
> question, written in like every other page. Its data and generator work is unchanged. `Show what the sermon
> teaches` no longer exists there: blocks arrive by scrolling.

In the faculty sheet, under the question and above `Show what the sermon teaches`:

```
 02 — HEAR
 What are you telling yourself while you wait?

 ┌──────────────────────────────────────────┐
 │ ROMANS 6:21–22                           │
 │ 21 What fruit did you reap at that time… │  ← soft grey
 │ 22 But now that you have been set free   │
 │    from sin and have become slaves to    │
 │    God, the fruit you reap leads to      │
 │    holiness…                             │  ← the key part: ink, underlined
 │                                          │
 │ Notice what you're now free to do.       │  ← the focus line
 └──────────────────────────────────────────┘

 [ Show what the sermon teaches ]
```

- **Always visible:** it shows before the answer is revealed, and in the reader's
  chosen translation.
- **Sheet only:** nothing is added to the board.
- **Highlight:** full ink with a fine underline, against soft grey. It doesn't rely on
  colour alone, and isn't red or a background tint.

## What each faculty carries

| Field | Example | Rule |
|---|---|---|
| Reference | Romans 6:21–22 | 1–3 verses, inside the day's own passages |
| Key verse | 22 | Inside that range, and reads in BSB and KJV |
| Phrase per translation | BSB and KJV wording | Optional, up to about 12 words, exact match |
| Focus line | Notice what you're now free to do. | Different on each of the day's faculties |

**Which highlight the reader gets:**
1. Reading BSB or KJV with a valid phrase: that phrase.
2. Otherwise, including NIV, ESV and NLT: the whole key verse. Phrases are only ever
   stored for the two public-domain Bibles, because the licensed text has its own
   caching terms.

## API (`api/`)

**Data.** A nullable `scripture` on each faculty in `generation/journey.ts`, defaulting
to null. It lives in the existing `plan_days.journey` JSON, so there's **no migration**.

**Generator** (`prompts/formation.ts`, `stages/formation.ts`):
- The task gains the day's passages (main and `alsoReferenced`) with their BSB and KJV
  verse text from `createBibleStore`, as `plan-days.ts` already uses it. Only
  public-domain text goes to the model.
- The prompt asks for the fields above, and says the highlight must serve that
  faculty's sermon point. `PROMPT_VERSION` is bumped.
- **Code checks in `mapFormation`,** following its existing pattern of retrying, then
  repairing on the last attempt with a note:

| Check | If it fails |
|---|---|
| Range is inside the day's passages (for a chapter-only reference, anywhere in that chapter) | Retry; last attempt uses the day's main passage |
| At most 3 verses | Retry; last attempt cuts to the key verse |
| Key verse is inside the range and reads in both translations | Retry; last attempt uses the range's first verse |
| Phrase is an exact match inside the key verse in that translation | Drop the phrase and keep the verse (no retry) |
| Focus line passes `framingProblem` and `quoteProblem` | Existing `settle` handling |
| No two focus lines in a day are the same | Retry; last attempt keeps it with a note |
| Every passage of the day appears on at least one faculty | Retry; last attempt keeps it with a note |

**Verse text** (`services/study-service.ts`): `GET` study day gains `facultyScriptures`,
each faculty's verses in the reader's translation, with repeats looked up once. It's
loaded the way `loadSupporting` does. Bundled text costs nothing, and licensed text
goes through the gateway. A failed lookup is left out, and the app falls back to the
day's passage.

**Contracts:** `contracts/study.ts`, `generation/journey.ts`.

## App

**This plan is the plan-mode approval for the `src/core/api` edits.**
- `contracts/journey.ts`, `contracts/study.ts`: the new fields, nullable or defaulted so
  caches and old plans still parse. `BACKEND_SCHEMA.md` updated.
- `features/plans/logic/faculty-scripture.ts` (pure): picks what to show and splits the
  verses into plain and highlighted parts.
- `features/plans/components/FacultyScripture.tsx`: reuses `PassageCard`, `Span` and
  `MonoLabel` `emphasis` from the Scripture step, and the underline pattern from Quick
  Check.
- `use-plan-board.ts`: reads `useStudyDayQuery` for the opened faculty's day, and loads
  the current day when the page opens so the verses are normally ready. I'll first
  confirm that reading a study day doesn't mark it started.
- **While loading:** a skeleton, no spinner. **On error:** a contextual message with
  retry. Done never depends on it.

## Plans that already exist

No backfill. Their faculties show the day's main passage in the reader's translation,
with no focus line and no highlight. **You'll need to generate a new plan to see the
real thing.**

## Not in this work

**`supportingScriptures`:** I raised this as a possible conflict with your rule, and the
current pipeline turns out to write it empty, so new plans don't get any. Older plans
may still hold some, and the API still serves the field. It's worth removing later, and
I'd keep it out of this change.

## Docs
ADR 0047, `docs/specs/interactive-mode.md` (each faculty's Scripture and its checks),
`BACKEND_SCHEMA.md`. The privacy inventory is unchanged: nothing about the reader is
sent, only public-domain verses to the model.

## Verification
1. **Tests, red shown first,** for the parts that protect trust:
   - each row of the generator checks table, including a made-up phrase being dropped and
     a verse outside the day's passages being refused
   - `facultyScriptures`: reader's translation, repeats looked up once, failed lookup
     left out
   - contracts: old plans and caches still parse
   - highlight parts: phrase found, phrase missing, key verse missing, licensed
     translation
2. **No screen tests for now,** matching how we've been working on this page. Those stay
   owed with the journey's other tests.
3. **Gates:** API tests and build, app typecheck, lint, touched suites. Security review,
   since `src/core/api` and `api/` change.
4. **By hand:** generate a real plan through the app, then read every faculty's Scripture
   on a couple of days. Code can confirm the words exist, but not that the emphasis is
   right. I'll also report generation time and any repair notes.
5. **On your phone, in Expo Go, after a reload:** the card's look, BSB and KJV phrases, and
   an older plan's fallback. No simulator.

Nothing is committed.
