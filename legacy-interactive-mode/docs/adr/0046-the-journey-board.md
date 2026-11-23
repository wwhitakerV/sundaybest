# ADR 0046 — The journey board (board v3) and the day band

- **Status:** Accepted, on trial
- **Date:** 2026-11-02
- **Deciders:** @wwhitakerv
- **Amends:** ADR 0045 (which board a plan page lands on)

## Context

The stage still read as separate slides carrying too much text. The trial is a
simpler page on the track's sculptures and drawing, where the top of the page
always says what the focused step asks, and moving between days is a moment.

## Decision

- **The journey (`JourneyBoard`) is the default board.** The stage (v2) and the
  track (v1) stay behind the developer menu.
- **The head** takes the old title's box, and its words always fill it, short or
  long (`DisplayTitle` `fill`). It holds the focused step's day, faculty and question. `Formation` and the About button go.
  The plan's title is in About this plan, under More.
- **A permanent footer:** where the step sits, and Start, Continue, Open again, or
  nothing on a locked day. Continue is the next to do of a day under way.
- **The day band (`day-band.ts`, `DayBand`):** between two days, a white band in
  the same scroll. It enters 120pt tall and grows to fill the screen over 120% of
  the screen's height in scroll, holds through 70%, and collapses the same way
  going out, settling far more gently than steps do. The old day rides its top edge away and the new day rides in on its
  bottom edge. It's a pure function of position, so it reverses exactly under the
  finger, with no timers or separate speed effect.
- **The band's words are centred:** `DAY 02 / 07` at 16pt, the title in `display`
  (37pt) with its lines balanced (`balanced-lines.ts`, as iOS won't), and the focus in
  `reading`. If a long focus reads badly centred, left-align the whole block, never
  a mix.
- **It opens on the day screen,** of whatever's next to do, at any point in the study.
  Before any day's begun, that screen's subheading is the day's focus. After that, the
  current day's shows its faculties in its place on one flowing horizontal line, evenly
  spaced, the one in hand in the middle in full ink, the rest running off either side. Words and a line only, no
  faculty sculptures: this screen stays formal and calm.
- **Every day is always in the scroll.** Finishing a day only changes what its band
  and footer say.
- **A band is a place to stop.** Its middle is a resting place, with
  `Scroll to continue` in a black section across its foot, and `Scroll to go back`
  across its head when there's a day above it. A throw lands on it and never carries past: only
  scrolling on or throwing from inside it goes past.
- **Only one day's sculptures show at a time,** swapped while the band covers the
  screen.

## Consequences

- The band draws over everything, the header too, so at its full the screen is bare.
  Back and More can't be reached while resting on a band: the reader scrolls off it.
- The band is ordinary animated views and the board moves existing Skia layers, so
  no Skia objects are made on the UI thread.
- **Tests are owed.** The user asked to see this first, so it was built without the
  test-first rule; `day-band.ts`, the footer's action rule and the screen need tests
  if the trial is kept, and `PlanOverviewInteractive` still stubs only v1 and v2.
