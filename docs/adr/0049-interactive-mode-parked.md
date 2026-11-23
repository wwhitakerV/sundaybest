# ADR 0049 — Interactive mode is parked for the first release

- **Status:** Accepted
- **Date:** 2026-11-19
- **Deciders:** @wwhitakerv
- **Amends:** ADR 0039 (plans as a library), ADR 0040 (faithful exposition),
  ADR 0041 (kept sermon points), ADR 0042 (no sermon quotes): their faculties
  parts are parked
- **Parks:** ADRs 0044–0048, moved to `legacy-interactive-mode/docs/adr/`

## Context

Interactive mode turns each day into six stages built around the sermon: the
plan board, the faculties (see, hear, understand, do, speak, examine), and on
the API the faculties step, the See/Hear clips, the masterplan writer, the
voice profile and the word bank. It was being built beside Read and was
partly wired into the app: a plan with a `journey` opened on the board, not
in Read.

The app needs to ship. Interactive mode isn't finished, and the first release
must ship only Read, with no interactive code left in the app bundle or the
API.

## Decision

- **All of it moves to `legacy-interactive-mode/`**, mirroring each file's
  original path: `src/`, `tests/`, `assets/formation/`, `scripts/formation/`,
  `api/src/`, `api/tests/`, `api/drizzle/` (migrations 0016 and 0017, never
  deployed), `docs/`, and the earlier integration handoff as `handoff/`.
- **Shared files are restored to Read as it was** (HEAD's versions, or the
  version before interactive changes landed). A copy of each, as it stood
  with interactive mode wired in, is kept in `legacy-interactive-mode/shared-files/`.
- **Read improvements made along the way stay:** per-step
  `reasoning_effort`, `failed-fields`, the plan step's empty-day check, the
  outbox dropping a payload it can't read, and the study API split out of
  `sundaybest-api.ts` (without `finishFaculty`).
- **Stored data keeps working.** `plans.formation` and `plan_days.journey`
  (migration 0011) keep their Read metadata: the points, each day's point
  ids, passages and Read coverage. Rows saved with faculties, a closing, a
  masterplan or a voice still parse, with those keys dropped. On the phone,
  device migration 12 (`plan_modes`) stays as it ran, and migration 13 drops
  the table, so a development phone that ran the interactive build is cleaned
  up and stays on a version the app knows.
- **The folder is excluded from the build:** `tsconfig.json`, ESLint and
  Prettier ignore it, and Jest, knip and Metro never reach it.
- The prompt version moves to `sundaybest-staged-48`, so no plan written
  with faculties is reused.

## Consequences

- Plans are Read only again: a 7-day plan with Quick Check is 15 model calls,
  not 35 or more, and no faculties step can fail a Read plan.
- The API no longer has `PUT /v1/plans/:planId/days/:dayNumber/faculties/:faculty`.
  The plan and study day lose `finishedFaculties`, `focus`, `journey` and
  `stageVerses`, on the server and in the app's contracts.
- Bringing it back is a deliberate project, not a revert. Follow
  `legacy-interactive-mode/README.md`: move each file back, re-apply the
  shared-file changes against the code as it is then, restore the two
  migrations as new numbers, and settle the privacy wording before it ships.
