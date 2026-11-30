# ADR 0058 — Everything ready at launch: warm the cache, build the tabs ahead

- **Status:** Accepted
- **Date:** 2026-11-27

## Context

Pages waited on their data as they opened, and tabs were built on their first
tap. Two problems followed:

- **Plan complete misjudged its opening.** It opened before the phone had said
  whether its planet had been seen, so it assumed the opening would play. That
  left its title and close hidden (`Arrive` now also covers this case).
- **The tabs were slow on first tap.** Expo Router's tabs are lazy by default,
  so Plans, Progress and Settings were each built on their first tap, while
  the app was still busy after launch.

The reader should never wait for a main page or a plan's page.

Some of this already existed:

- **Seeding from the phone:** `OfflineCacheHydrator` fills TanStack Query from
  the phone's saved copy before the app mounts: the reader, settings,
  reminders, plans, each plan's details, study days and Quick Check sessions.
- **The reveal:** it waits only on the reader, their plans and their settings.

Three things were missing:

- **Progress's lists:** the week, The Word, reflections and Quick Checks are
  memory-only, because some carry Scripture text.
- **The phone's own records:** remembered planets, plans opened and reflection
  answers were read only when a page asked for them.
- **Expiry:** anything not shown was let go of after 10 minutes and loaded
  again.

## Decision

**The server-data cache stays the one store.** There is no second app-state
store: what's warmed goes into TanStack Query, under the same keys the pages
read.

- **One options factory per query,** shared by a page's hook and the warm-up:
  - in `src/core/api/query-options.ts`: plan, study day, week, The Word,
    reflections and Quick Checks
  - in `src/core/storage/*-queries.ts`: remembered planets, plans opened,
    reflection answers and their count
  - **Key helper:** `planPromptIds` names a whole plan's reflection questions
    for both, so their reflection-answer keys match.
- **`LaunchWarmup`** (`src/core/providers`) draws nothing. Once the reader and
  their plans are known, it prefetches:
  - every plan's details, and from each its answers and their count
  - Progress's four lists
  - the remembered planets and plans opened

  It runs again whenever the app comes back to the front. `prefetchQuery`
  fetches only what isn't fresh and never throws: a failure is the page's to
  show. It is not on the reveal's path, so the reveal still waits only on the
  reader, plans and settings.

- **Kept for the session:** warmed queries set `gcTime: Infinity`
  (`SESSION_GC_TIME`). Their `staleTime` is unchanged, so a page still
  refreshes quietly behind what it already shows.
  - **Reflection answers and their counts are the exception.** They keep the
    default lifetime: they're the reader's own writing, and a phone read
    takes milliseconds. They're warmed at launch, but never left in memory
    once no page shows them. A plan reset's invalidation therefore leaves
    none of the deleted text behind for long (ADR 0006: sensitive data
    shouldn't outlive its use, even in memory).
- **The tabs are built ahead:** they set `lazy: false`, so Expo Router builds
  every tab just after Home's first render, behind the launch intro.
- **Progress's planet is built while its tab is hidden.** `usePlanPlanet`
  starts its visit, drawn still at what it will play from (`waiting`, which
  `PlanetRoom` passes on as `held`). The change plays when the tab comes on
  screen. Nothing is marked seen until then.

**Tests of one page turn the warm-up off** (`AppProviders`' `warmup`, off in
the test render helper), so each test states only the requests that page
makes. `LaunchWarmup` has its own tests, and `AppProviders` has one test that
it's mounted by default.

## Alternatives

- **A global store loaded at launch** was rejected. It would duplicate the
  query cache, and AGENTS.md forbids copying server state into a second store.
- **Freezing hidden tabs** was left out for now:
  - `freezeOnBlur` does nothing in Expo Router 58.
  - Its replacement, `activityEnabled` (React Activity), tears down every
    effect on each tab switch, which risks Home's flight and the header
    entrances.
  - Hidden tabs already rest: only cache updates re-render them, and the
    planet's clock stops when unfocused.

  Freezing can follow if it's measured to help.

- **Making the reveal wait on everything** was rejected. A slow network would
  hold the launch; the intro's ~6s already covers the warm-up.

## Consequences

- **Launch does more work.** It's spent while the intro plays, and every main
  page and plan page opens with its content.
- **Memory grows:** plan JSON for the session, plus one planet built for
  Progress. The reader's answers aren't held for the session.
- **The server is asked more often.** Each return to the front refreshes
  what's stale (up to every plan plus Progress's four lists), so its access
  log roughly follows app opens. All of these are first-party requests that
  already existed. No new data leaves the device.
- **A new kind of query a page reads should get a factory.** It is added to
  the warm-up if a main page or plan page opens on it.
