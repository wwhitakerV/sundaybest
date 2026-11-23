# ADR 0045 — The stage landing (board v2) and the faculty sheet

- **Status:** Accepted
- **Date:** 2026-11-01
- **Deciders:** @wwhitakerv
- **Amends:** ADR 0044 (the plan page lands on the board): the board it
  lands on, and where About this plan and the plan as text live; the spec's
  decision 5 ("opened" now "finished")

## Context

ADR 0044's board — every day's faculties riding vIdeal 2's stacked track —
worked, but read as icons along a scroll. The landing needed choreography:
the reader enters, knows where they are, notices one beautiful sculpture,
is curious about what it holds, and knows how to begin — a living piece of
fine art, never Duolingo, and never mechanical (dead-centre objects, every
stage alike, identical sheets, hard snapping).

## Decision

- **The stage (`StageBoard`) replaces the track as the plan page's board.**
  The track stays as v1 (`TrackBoard`), picked from the developer menu
  ("Plan board: Track (v1)"), development builds only.
- **The opening:** a plan's first visit on the phone (`useOpenPlan`: asked
  before the visit's recorded) opens on its title, large (`IdealHeader`).
  Once the board moves — and on every visit after — the masthead settles:
  the plan's title in one small tracked line; the day in hand leads
  (`DAY 01 / 07`, its title, its focus), changing as the board crosses days.
- **The composition (`stage-track.ts`):** the station in hand is the
  centrepiece — largest, strongest light and shadow — in a hero place off
  the page's middle, each faculty on its own side in turn; its words (stage
  line, question, Begin) on the other side, ragged; the passed station
  rising away under the masthead, the next below, smaller and partly in
  view; a fine pencil line object to object; `NEXT — HEAR ↓` at the foot.
- **Each day opens with its own station:** its number of the plan's, its
  title and focus, set large, no sculpture. A locked day's are muted.
- **Motion:** the finger and the sculptures move one to one; a throw glides
  and settles gently as it slows (a softer pull than v1's), never snapping
  mid-glide.
- **The faculty sheet:** the centrepiece tapped, or Begin, opens it (a
  neighbour tapped comes into the hand instead). Its own sculpture heads
  it, set as it sits on the board; then its stage, transition and
  question; `Show what the sermon teaches` reveals the answer, reflection
  and commitment (shown, not chosen); **Done** finishes the faculty.
  Closing it any other way finishes nothing. Nothing opens by itself, and
  the board doesn't move: the reader chooses to go on.
- **Finished faculties are kept on the server** (`plan_faculty_progress`,
  `PUT /v1/plans/:id/days/:n/faculties/:faculty`), beside Reader steps,
  never marking them; offline, through the outbox. A day is done, in part
  2, when all six are **finished** (Done), not merely opened.
- **The board opens on the next thing to do:** today's first faculty not
  finished, its last once all are.
- **Less on the page:** About this plan and the plan as text move into More
  on interactive plans; the stage has no floating button or header About.
- **Each day's focus** (`plan_days.focus`) is sent with the plan and the
  study day.

## Consequences

- One more write route, and which faculties a reader finished reach the
  server — progress, not anything they write (privacy inventory updated).
- Choosing the commitment, yesterday's check-in and completing an
  interactive day are part 2.
- Both boards are Skia; screen tests stand in for them
  (`tests/mocks/plan-board.tsx`), and the composition is judged in Expo Go.

## Alternatives considered

- **One hero alone, the next off screen.** Rejected: neighbours partly in
  view say there's a journey, and where it goes.
- **A page per stage.** Rejected for the track's own feel, made gentler.
- **Recording a faculty as it opens.** Rejected: Done is the reader
  completing it.
