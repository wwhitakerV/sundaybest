# ADR 0052 — A plan reads every Scripture its sermon cites

- **Status:** Accepted
- **Date:** 2026-11-20
- **Deciders:** @wwhitakerv
- **Amends:** ADR 0040 (faithful exposition)

## Context

ADR 0040 put every chapter the sermon names on some day — but a day stored
one passage. The others the sermon cites in a day's part were kept in the
day's `journey.alsoReferenced`, never served and never read. About this
plan's "Scriptures referenced" was a separate list the model wrote, so it
drifted from the days. In "Wisdom and Wonder" the Scripture steps read only
Matthew 13; Psalm 23, Romans 1, Ephesians 1:13 and Hebrews 12 were cited and
never read, and About missed Hebrews 12.

## Decision

- **A plan reads every Scripture its sermon cites,** even a one-day plan. A
  day reads its own passage first, then the other passages the sermon names
  in its part, each with verses.
- **A chapter named without verses** is read whole when it has 12 verses or
  fewer. A longer one is read in the verses the sermon's words point to; when
  they point to none, it's read whole, and the generation notes say so.
- **About's Scriptures are the days' passages,** in day order, de-duplicated.
  The model no longer writes the list, so the two can't differ.
- **The final check** fails a plan when a chapter the sermon names (and the
  Bible has) is read on no day. The worker retries it as any failed check.
- **Storage is additive:** the day's own passage stays
  `plan_days.scripture_reference_id`; the others are rows in
  `plan_day_scriptures`, each a shared `scripture_references` row, so their
  text is fetched and cached (licence permitting) as the day's own is.
- **The API** serves `scriptureReferences` on a plan's day and `scriptures`
  (translated) on the study day, its own first. A passage that can't be read
  is left out of the study day; the day's own passage is required.
- **The app** gives the Study's Scripture step a page per passage ("Scripture
  1 of 2", as Reflect counts its questions), and Plan Detail's Scripture line
  names them all when they fit one line, else the first and how many more. A
  Study day is kept on the phone only when every passage may be. Older days
  cached without the new fields read their own passage alone.

## Consequences

- Progress, Day complete's key verse, the library's folio and Quick Check
  keep using the day's own passage.
- `PROMPT_VERSION` moved to 49, so no plan written under the old rules is
  reused. Existing plans keep their single passage until rebuilt.
- A day's minutes count every passage's verses.
