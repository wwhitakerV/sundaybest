# ADR 0053 — Study steps complete on landing; Reflect is optional; any order

- **Status:** Accepted
- **Date:** 2026-11-22
- **Deciders:** @wwhitakerv
- **Amends:** ADR 0051 (Plan Detail, the days first)

## Context

A step completed only when Next carried the reader past it, and only in
order: Devotion, Scripture, Reflect, Pray. The API refused any other order,
the response contracts (server and app) accepted only an in-order run of
steps from Devotion, the Quick Check waited for Pray, and a day finished only
with all four. Plan Detail lets every stage open in any order, so a reader
could read a stage and still see it undone. And Reflect — writing an
answer — held back the Quick Check and the day though it's the one step that
asks something of the reader.

## Decision

- **Landing on a page completes it.** Devotion and Pray complete when their
  page is shown; Scripture once every passage's page has been, this visit.
  Next only turns the page. (`completedOnLanding`, `useStepLanding`.)
- **Reflect completes when every question has a non-blank answer**, and it
  is **optional**: clearing an answer later doesn't undo it.
- **Any order.** The API records any step at any time; completed steps are
  still listed in the study's order, each once (the contract checks that,
  not that they run from Devotion).
- **The Quick Check unlocks, and a day finishes, with Devotion, Scripture and
  Pray** (and the Quick Check, when the plan has one). A day can finish with
  Reflect undone; its ring stays grey on Plan Detail.
- **What's next** passes over Reflect once Pray's done (`findNextStep`), so
  an optional step never holds the red START / CONTINUE.
- **The Quick Check's launch always shows first** — for an attempt under way
  ("Continue Quick Check · 4 of 10 answered") and after Take it again —
  never straight on a question. A finished one opens its results.

## Consequences

- A tick on Devotion, Scripture or Pray means "opened", not "read to the
  end". That's the trade for not making the reader press a button.
- The relaxed contract must reach the app with or before an API that returns
  steps that skip one (`[read, scripture, pray]`): older builds reject those.
- The pages seen are this visit's: a Scripture day left part-way needs its
  passages seen again, in one visit, to complete.
