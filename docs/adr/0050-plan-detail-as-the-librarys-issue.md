# ADR 0050 — Plan Detail is set as the library's issue

- **Status:** Accepted
- **Date:** 2026-11-19
- **Deciders:** @wwhitakerv
- **Amended:** 2026-11-20 (see the end); its layout is replaced by ADR 0051

## Context

Plan Detail kept its September look:

- a full-bleed hero in the sermon's own colours, its still washed over it, the artwork held back as the page scrolled;
- everything centred;
- the days as calendar-dated tiles with padlocks;
- the step you're on as a red disc on a grey card.

Its Back and More floated over the page in two looks, cross-fading as the hero left. Content scrolled under the status bar and those buttons with nothing behind it.

Since then, Home (`PlanFeature`) and the Plans library (`PlanIssue`, ADR 0039) set a plan on the white page, as a publication would:

- the artwork at 16:9;
- a folio of its church and Scripture;
- a left-aligned title in Canela;
- its days as numerals (`DayMarks`).

Plan Detail was the last page in the old look.

## Decision

- **The frame.** Plan Detail is a `ScrollScreen` like any other page: Back and More in its header, the page scrolling under the header's fade.
- **The plan at the top** (`PlanDetailIssue`), as the library leads with it:
  - the artwork, still the target of Home's zoom;
  - the folio, the title (`SerifTitle` `feature`) and the series;
  - one black full-width Continue. The tab bar takes it once it's under the header (`useDetailContinue`).
- **Its days** are the library's numerals, to pick from (`DayPicker` and `describeDayPicks`, in `@/entities/plan`):
  - done in ink, the day it's on in the accent, the rest faint;
  - the day picked has a short ink rule under it;
  - each numeral is tapped at 44pt;
  - no padlocks and no dates. A locked day, once picked, says when it opens.
- **The step you're on** is marked in ink, the page's Continue colour. The accent is kept for the day it's on, as the library keeps it.
- **Retired:**
  - Plan Detail's hero (`PlanHero`, `HeroBackdrop`, `HeroContentFade`, `getHeroContentFade`), its scroll and parallax, and its two-look nav and status bar;
  - the tile rail (`PlanJourney`, `DayRail`).
- **Kept:** `HeroContent` and `getHeroPalette` stay for Home's red Start here. `DayTile` stays for Progress's week.

## Consequences

- One look for a plan everywhere it's featured: Home, the library, and its own page.
- The step rows no longer change when pressed (the UI rules' "Pressing anything").
- Plan Detail is no longer an exception to the scrolling-page rule. Only Home draws its own hero.

## Amendment, 2026-11-20

Seen on the phone, three things changed:

- **The days are tiles, not numerals.** The numerals didn't read as something to tap. They're Progress's day tiles now, in one shared row (`DayTileRow`, `src/ui/molecules`): every day on the soft fill, a tick when done, a lock when not open yet, today's red dot, no dates, and the black outline springing to the day picked — the app's own way of showing a pick. `DayPicker` is gone.
- **No zoom.** The zoom landed on an artwork almost the same as the one it left, too quickly (iOS sets its speed), so it read as a hop. Plan Detail opens with a plain push from everywhere.
- **The step waiting shows under the title.** The library lead's line (`IssueStandfirst`, now shared): `REFLECT:` in the accent and its words, so where you are is plain without scrolling. The view model builds it once for both pages.
