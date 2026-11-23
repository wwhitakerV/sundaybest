# ADR 0044 — Interactive mode: the plan page lands on the board

- **Status:** Accepted
- **Date:** 2026-11-01
- **Deciders:** @wwhitakerv
- **Builds on:** ADR 0040 (faithful exposition: the faculties), the spec
  `docs/specs/interactive-mode.md`

## Context

Every plan made since ADR 0040 has an interactive day: six faculties (See,
Hear, Understand, Do, Speak, Examine), each a question, its answer, an
optional transition and reflection, and a commitment. They were stored on
`plan_days.journey` but never sent, so the app couldn't show them. The
Formation board (vIdeal 2's track) existed only as a preview in the
wordmark's development sheet, with placeholder words.

## Decision

- **The journey is sent.** Each plan day (`GET /v1/plans/:id`) and study
  day carries `journey`, null for plans made before faculties or a stored
  row that no longer reads. Read-only: nothing is written yet.
- **A plan page lands on its board.** Tapping a plan (anywhere but Continue)
  opens its interactive view: vIdeal 2's header and track, every day
  stacked down one track — the day's own station (its number and title),
  then its six faculties, each its object, its name and its question.
  - **Later days** are on it, locked: objects muted, a lock by the words,
    the day saying when it opens.
  - **It opens on the next thing to do:** the first faculty of the day the
    plan's on (day 1 for a plan not started; the top for a finished one).
    Once faculties can be opened (part 2), the first not opened.
  - **The ticker** counts within the day in hand, starting again at the top
    for the next.
  - **Only the objects near the one in hand are drawn,** so a seven-day
    plan's 42 cost what six do.
- **The header's pills** — Interactive | Reader, centred between Back and
  More (`ScreenHeader`'s `middle`, the app's `FilterPills`) — flip the page
  to the Reader view, today's overview, and back. Plans without a board
  show no pills and open in the Reader.
- **The mode is kept on the phone, per plan** (`plan_modes`, device
  migration 12). It's a preference, not anything the reader writes, and it
  must work before a plan is started. A plan with a board opens in
  Interactive until the reader picks the Reader.
- **About this plan** is a muted text button (`CompactButton` `muted`, with
  `Info`) at the top right of the board's header, in the red ring's place.
  It opens About in a sheet. It's not in the More menu.
- **The plan as text:** a round button floating at the board's foot
  (`List`) opens every day and its six faculties as rows; a tap glides the
  board there. A locked day's rows are muted and go nowhere.
- **Continue elsewhere:** on an interactive plan, Home's and the Plans
  lead's Continue open the plan page (its board). The lead's standfirst is
  the faculty waiting (`SEE:` and its question).
- **The preview goes.** The development sheet's Formation versions (v4–v8,
  vLine, vIdeal, vIdeal 2) and the procedural object code only they used
  are deleted; the real page replaces them.

## Consequences

- The tab bar steps away on the board, as it did on vIdeal 2; the Reader
  view keeps it and its Continue.
- Opening a faculty, choosing the commitment, check-ins, completing an
  interactive day and its history are part 2. A Quick Check, when a plan
  has them, will follow the commitment.
- The Reader view's restyle is part 3.
- The board can't be drawn under Jest (Skia): screen tests stand in for it
  (`tests/mocks/plan-board.tsx`); the track is checked in Expo Go.

## Alternatives considered

- **A switch on the overview, under the row of days**, with the overview as
  the landing page. Rejected: the board is the plan's main way in.
- **Keeping the mode on the server.** Rejected for now: nothing on the
  server needs it, and it must work before a plan is started.
