# ADR 0057 — The plan object: a plan's own planet, played on each visit and on its finish pages

- **Status:** Accepted
- **Date:** 2026-11-26

## Context

Progress shows SundayBest's plan object: a white plaster planet that grows a
sculpture and an inscription as the plan is studied, cracks as it goes on,
and breaks open when it's finished — its pieces parting in a red mist and a
cross rising from below. It was tuned in the sculpture gallery (development
builds only) on made-up plans; the real Progress fed it only how far the plan
was done.

Three questions had to be settled before it could show real plans:

1. **What's written round a real plan.** Only the reader's own words would
   be personal, but most days have none.
2. **When a change plays.** Steps are finished inside the study, not on
   Progress, so the planet can't animate the moment something changes.
3. **Where the plan ends.** The day's and the plan's finish pages are where
   the moment actually happens.

## Decision

**The planet is derived, never stored.** `planSculpture` (in
`@/entities/sculpture`, pure) builds everything `PlanObject` draws from the
plan alone: its sculpture recipe from its id, length and version (by when it
was made), what each day has grown from the steps finished (a Quick Check
counted once finished), how far it's done (each day equal, each step equal
within a day; whole once the plan's finished, as Reflect is optional), and
its inscription — each day's Scripture references and title, or, once a
reflection's written for the day on this phone, the reflection in the
title's place.

**Each plan plays only what hasn't been seen, once.** The phone remembers
how each plan's planet looked the last time it was shown anywhere — Day
complete, Plan complete or Progress (`planets_seen`, device migration 16;
`usePlanetsSeen`) — and `usePlanPlanet` plays from there to where it stands
(`playFrom`), then records it as seen. Coming from Day complete, Progress
simply shows it; a step finished part-way through a day plays on Progress
the next time it's shown. A plan never seen rests, except on Plan complete
(below). A remembered look ahead of where the plan stands (it was reset) is
ignored. Day complete always plays the whole of the day just finished.
Paged away and back in the same visit, it's at rest. This history: the
phone first remembered (migration 14), then for a while every visit replayed
the latest step (migration 15 dropped the table); replaying became a chore
once the finish pages showed each change, so migration 16 brings it back.
The burst takes 2 seconds, and on a page with spare
width the broken shell spreads further across, up to a fifth wider
(`spreadFor`).

**The finish pages are the plan object's moments.**

- **Both finish pages open the same way** (`useFinishIntro`): the planet
  alone, rising from the screen's foot over 1.5s and growing as it comes, to
  as large as the page is wide. Only once it's there does its change play
  (`held`), so it never plays while it's moving. It quickens
  as it arrives, and the day's markings are made the very frame it's there —
  started from the rise's own end on the UI thread — over 1.8s while it turns
  once (`finale`: its growth and its clock's speed, given by the page), so
  every new mark is seen, and its red edge light reaches on from where it
  was last seen with them (`litFrom`, on Progress too). On Day complete it
  slows back to its own turn as it settles; on Plan complete it slows once
  the last day's markings are made, and only then does its shell burst
  (`finale.burst`), so the pieces never break off a planet turning fast.
  Then it
  settles into its place, the words above the screen's middle come down and
  those below rise, and Day complete's dock rises. Plan complete's planet
  (2026-12-02) instead rises straight into its place at its own size and
  bursts there, so nothing moves after the break: its words begin a beat
  (`wordsAfterBurstMs`) after the burst, timed from the moment the burst is
  let go — above the planet first, then below it, its three rows one by one.
  Seen before, it's there as the page slides up, and the same words come in
  once the page is up. The pieces drawn live drift exactly as their resting
  images do (`pieceDrift`), from when they came to rest — read as the burst
  begins, not as the planet is first shown — so handing over can't show; Day complete can't be
  scrolled until the dock is up.
- **Day complete:** its first screen is the planet with the whole day's
  growth playing, then "Day N done" and the day's study title, centred.
  The sermon is the review's first section, a row that opens About this
  plan (without Reset), so the first screen stays one moment. It opens as wide as
  the page and settles to three quarters of it, and it stops turning while
  it's scrolled out of view: the planet's shader is the costliest thing on
  the page, every frame. It's drawn at its opening size throughout and made
  smaller; drawing it afresh at its settled size flashed it large for a
  frame. On the day that
  finishes the plan, the shell cracks to breaking and holds.
- **Plan complete:** laid out as Progress is, it is where the shell breaks
  open and the cross rises. Finishing a plan's last day goes straight here
  (the completion says when the plan's done: `planCompletedAt`): no Day
  complete for the last day. The first time, its whole last day plays, then
  the burst; after that the page is simply there, the planet open — coming in
  once all of it is ready (`useOpenEntrance`: ~0.4s, its pieces easing from
  110% to their places as it fades in; fade only under Reduce Motion), as an
  open planet does wherever it's shown — revised 2026-12-02: never fading in
  now; its pieces are drawn live until their images come, and it waits only
  for its look, `enterWaitMs` at most — and for its cross however long that
  takes (one copy, loaded once for every planet, `useCrossArt`), shown
  without it only if it can't be loaded at all. Its pieces' images are made a frame
  after it's first drawn, never in a render, so the page isn't held back. Opening a
  finished plan (Plans' library, its lead, search) opens its overview with
  Plan complete over it (revised 2026-12-02: Plan complete slides up alone,
  in the study, which is always over full screen so the page under it stays live, and once it's up lays
  the overview under itself, unseen and settled — `useLayOverviewUnder`),
  so closing it leaves the reader
  on the overview, which starts a finished plan on Day 1. Its three rows
  count this plan only, and open The Word, Your words and Quick Check for
  the plan over it.

## Consequences

- One source of truth: the plan from the server and the reflections on the
  phone. Nothing about the planet is stored.
- Changing how a planet is derived changes every plan's look. A recipe
  change goes through a new sculpture version (`sculptureVersion`), so plans
  already made keep theirs.
- The planet appears once the plan and its reflections are read. Each is local or already cached, so the wait is a frame or
  two, and Progress keeps the last plan's planet while the next is read.
- Share on Plan complete is drawn but does nothing yet.
- The planet's shader skips its crack map until the shell has begun to
  crack, and skips the carvings or the letters when their depth is 0.
