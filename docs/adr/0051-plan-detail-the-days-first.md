# ADR 0051 — Plan Detail v2: the days first

- **Status:** Accepted
- **Date:** 2026-11-20
- **Deciders:** @wwhitakerv
- **Amends:** ADR 0050 (Plan Detail as the library's issue)
- **Amended:** 2026-11-20, 2026-11-21 (see the end)

## Context

ADR 0050 set Plan Detail as the library's lead at full page: the sermon's
artwork, folio and title on top, Continue, then the days as a row of tiles
over the picked day's steps. On the phone the days still felt like an
afterthought. People come to the page to do today's study and to see what
they'll be learning; the sermon's artwork and title are the least of it.
The page also has to be as simple as it can be: nothing on it may distract
or confuse.

## Decision

- **One day at a time.** The page shows one day: today, unless another's
  picked; the last day once the plan's finished.
- **The sermon kept small.** A compact row at the top: the sermon's title
  and the channel that posted it (whatever YouTube names) on the left, its
  artwork small on the right. Its folio, series and the plan's About move
  to a sheet opened from an info button beside More in the header.
- **The day shown:**
  - its label (`DAY 3 · TODAY`, a finished day's date, or when a locked
    one opens);
  - its title, passage and minutes;
  - one Continue naming the step ("Continue · Reflect"), always in view.
- **Every step visible and tappable.** Read, Scripture, Reflect, Pray and
  the Quick Check (last, as one of them), each with a taste of what's in it,
  so each is worth seeing: the reading's first heading (or first sentence),
  the first verse, the first question, the prayer's title.
- **The days are the navigation.** The tab bar steps away; in the dock, seven
  equal pills (`DayPills`), always seven, as a week has, the slots past the
  plan's last day dashed, empty and inert.
- **The page fits the screen** (`ScrollScreen` `fixed`): only the steps
  scroll, so the day's words and Continue never leave the screen.
- Completed and Coming up lists are left out for now.

## Consequences

- The tile row, the hand-over of Continue to the tab bar, and the issue top
  (`PlanDetailIssue`, `SelectedDay`, `QuickCheckFollowUp`) are gone from
  Plan Detail. `DayTileRow` stays for Progress.
- The library lead keeps its folio and the step waiting, built by the same
  view model.
- A 1- or 2-day plan shows mostly empty slots in the dock; if that reads
  wrong, the fallback is to show only the plan's days, centred.

## Amendment, 2026-11-20 (after the phone review)

- **The sermon moves into About this plan.** The page starts with the day;
  the sheet (only its grabber at the top) opens with the sermon's artwork at
  the left and its title and channel beside it, then "About this plan".
- **The days are one bar:** the tab bar's own capsule (`DayBar`), its grey
  pill behind the day shown, a faint dot in the slots past the plan. It
  replaces the separate pills.
- **The steps:** the step you're on shows its whole taste (up to four
  lines), the rest one line; Scripture's taste is the verse alone, in the
  Scripture face; done steps recede, those to come stay readable; the
  waiting Quick Check says "7 questions", with "AFTER PRAY" at its label's right (amended 2026-11-21).
- **About's styling:** the takeaways run to the sheet's edges, as cards on
  the soft fill with no edge; the Scriptures referenced are one line, not
  chips.
- **The day shown widens in the bar** to read "Day 3", the other days close
  (never under 44pt); the day's title is the page's H1 (`DisplayTitle`); and
  the sermon's artwork sits small beside the day's label, opening About.
- **The steps are one list card** (`DayStepList`), as Settings and Progress
  set their rows: a step done is a short muted line, the step you're on the
  one tall row with its taste in the reading serif, steps to come one line
  each; a chevron on every row that opens. The vertical line and its circles
  are gone.
- **The steps are a progress map.** Every step reads in full with its own
  icon; a tick (done) or lock (not open) sits at the right; no chevrons,
  since a step opens the study sliding up. The step you're on is lifted —
  more room, a larger icon and name, its taste in the reading serif — not the
  rest faded.
- **The day bar is drawn from the tab bar's own parts** (`TabCapsule`,
  `TabRow`, `useTabBarReveal`), so the two look and move alike, including the
  tab bar's rise on arrival.
- **A locked day whose date has come says "Opens after Day 1"**, as Progress
  does; references use an en dash everywhere (`formatReference`).
- **The stages are an order of service** (`DayStepList`): numbered entries in
  tracked capitals over their full content in the editorial faces, hairlines
  between, the stage you're on framed by heavier rules and its label red with
  "NOW". It replaces the list card, which read as a settings screen.
- **Stages to go into, sized to fit.** The day and its state are the
  header's title; the art sits right of the day's title; the Study's step
  bars show the current step at a glance. Each stage is a label over one
  short line naming what's inside (not its full content), in one size, with
  hairlines only. The page measures the room and takes one of three fits so
  it never scrolls at the default text size on any iPhone.
- **The sermon's artwork is the header's right-hand button,** opening About
  this plan, which becomes the plan's home: the sermon, its three actions
  (reminder, how plans are made, reset) as equal muted squares, and the
  overview. The ⓘ and ⋯ buttons and the More menu are gone; the day's title
  runs the full width.

## Amendment, 2026-11-21

- **Under the day's title, a summary, then its minutes.** The plan step
  writes each day's title and a one-line summary together, so the summary
  says what the title means (`plan_days.summary`). The passage leaves the
  line under the title: the Scripture stage names it. A plan made before
  days had a summary shows only its minutes.
- **The day's title is set looser** than Home's hero (`DisplayTitle`
  `page`, -0.5), the header's day is in ink with only "Today" red, and the
  sermon's art in the header is 40pt tall.
- **The order of service closes with a hairline,** and a waiting Quick
  Check's line is its count, "AFTER PRAY" at its label's right.
- **The stage you're on is painted, and the page says less.** Its label sits
  in white on the wordmark's paint in SundayBest red, bleeding in from the
  screen's edge, every label row keeping the paint's height so nothing
  shifts; it replaces "NOW", the red label, the step bars, and the static
  "THE ORDER OF THE DAY" heading, which said nothing that changed from day to
  day. The line under the summary is the minutes alone: the stage and
  passage counts hardly vary and are on the order itself.
- **Stages open in any order; the paint marks the first not done.** A Quick
  Check is painted only once all four study stages are done, so there's
  never more than one. The fit measures each stage as drawn, so a line that
  wraps on a narrow phone (two at most) is counted.
