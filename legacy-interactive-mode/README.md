# legacy-interactive-mode — parked, not retired

**Interactive mode, put away on 2026-11-19 so the first App Store release
ships only Read** (ADR 0049). It's meant to come back. Nothing in the app or
the API imports from this folder.

Interactive mode turns each day of a plan into six stages built around the
sermon: **see, hear, understand, do, speak, examine**. Every day you hear your
own pastor, you respond, and the app remembers what you said. The full design
and its phases are in [docs/sermon-led-plan.md](docs/sermon-led-plan.md).

None of it builds or runs as it stands: `tsconfig.json`, ESLint and Prettier
ignore this folder, and Jest, knip and Metro never look in it.

## What's here

The folder mirrors each file's original path.

| Path | What it is |
| --- | --- |
| `src/features/formation/` | The board: journey, stage and track boards, day band, faculty pager and pages, art |
| `src/features/plans/` | Board view, mode pills, faculty / about / text sheets, `use-plan-board`, `use-plan-mode`, `board-days`, `faculty-blocks`, `faculty-names`, `plan-mode` |
| `src/core/api/` | `contracts/journey.ts`, `journey-queries.ts`, `study-api.ts` (with `finishFaculty`), `study-day-cache.ts` (stage verses) |
| `src/core/storage/` | `plan-modes.ts`, `plan-mode-queries.ts` (device table `plan_modes`) |
| `src/ui/ribbon/` | The typed ribbon, moved out of Home so faculties could share it, with `onLetter` and `hurry` |
| `src/ui/organisms/tab-bar/tab-bar-paper.tsx`, `src/theme/formation-paper.ts` | Formation vIdeal's paper, also laid under the tab bar |
| `assets/formation/`, `scripts/formation/` | Faculty artwork (24 MB) and the scripts that whiten it and copy lucide icons (`build:formation`, `build:formation-icons`; they need `sharp`) |
| `tests/` | The tests and mocks for all of the above |
| `api/src/generation/` | Faculties step (`stages/formation`, `prompts/formation`, `prompts/interactive-*`), See/Hear clips (`moments`, `write-moments`), masterplan writer (`write-masterplan`, `stages/masterplan`, `stages/stage-writers`, `stages/voice-profile`, `prompts/masterplan`, `prompts/interactive-stages`, `prompts/voice-profile`, `prompts/repair`), day phase (`write-day`), word bank (`word-bank`, needs `compromise@14.19.0`), checks (`broken-text`, `stage-shape`, `stage-scripture`, `day-blocks`, `framing`), reports (`unsaid-report`, `masterplan-document`), `interactive-writer` |
| `api/src/routes/dev-masterplan.ts`, `api/src/services/faculty-progress.ts`, `api/src/worker/sermon-voice.ts`, `api/src/dev-admin/write-day-command.ts` | Dev masterplan and unsaid-words endpoints, the faculty-finished route's service, the voice-profile store, and `npm run dev:write-day <planId> <day>` |
| `api/drizzle/0016_faculty_progress.sql`, `0017_voice_profiles.sql` | Never deployed. Bring them back under new numbers |
| `api/tests/` | Their tests |
| `docs/` | `specs/interactive-mode.md`, ADRs 0044–0048, `ScripturePlan.md`, `sermon-led-plan.md` |
| `handoff/` | The earlier V3 integration handoff (was `SundayBest_Interactive_Mode_Integration_Handoff/`) |
| `shared-files/` | **Copies of every shared file as it stood with interactive mode wired in.** The live versions went back to Read. Diff a copy against the live file to see what interactive mode changed in it |

`shared-files/` covers:
- **The app:**
  - the plan overview and its view model, PlanNav's `middle`, the More menu's board items, `describeNextFaculty`;
  - Home's and the library's Continue going to the board;
  - contracts (`finishedFaculties`, `focus`, `journey`, `stageVerses`), the outbox's `journey.finishFaculty`;
  - `plan_modes` in the device wipe, `useOpenPlan`;
  - the theme tokens and the `CompactButton` / `RoundedEdge` / `ScreenHeader` / `DisplayTitle` / `MonoLabel` / `SFProBody` variants only the board used;
  - the tab layout's paper provider.
- **The API:**
  - the pipeline with the faculties step, voice and masterplan writer;
  - the step runner's `writer` / `masterplanOnly` / `voice` / `layout` / `attempts` / `atMost(12)`;
  - the caller's `two`/`alone` layouts;
  - `journey.ts` with every stage schema;
  - contracts, routes, services, schema, the worker's voice store, `GENERATION_MASTERPLAN_ONLY`;
  - the reasoning map, the review page's interactive column, the prompt context wording;
  - the tests at their interactive call counts.

Deleted before parking, and only in git history (`9b92463` and earlier):
- the Formation preview route;
- the stone, icon and plaque art;
- `PlanLead`, `DayCarousel`, `PlanPageSkeleton`.

## Where it stopped

- **Writer:**
  - the masterplan writer (`INTERACTIVE_WRITER = "masterplan"`), prompt version `sundaybest-staged-47-masterplan`, generator `sundaybest-openai-47`;
  - model `gpt-5.6-luna`;
  - reasoning: high for the faculties, voice, masterplan, repair and every stage writer; none for the title; medium for the rest.
- **Pipeline:** the voice profile (once per sermon), then per day the clips, the masterplan, six stage writers plus a closing, and repair-in-place for words outside the sermon's word bank (up to 3 rounds, no throw-outs).
- **Last run:**
  - Day 1 of plan `8887f292-8a22-4660-869d-7e6f9468b943`, written from its masterplan: 3 repairs, no throw-outs.
  - Its plan row is still in the local database.
  - The voice-profile and faculty-progress tables were dropped from it.

## Open work when it was parked

1. **Three day-writer fixes, proposed and not made:**
   - send a line the broken-text check calls "stops mid-sentence" to repair instead of dropping it. This is what left Day 1's Understand empty.
   - put the no-yes/no-questions rule back in each stage prompt's HOW TO WRITE, plus a code check that sends any question starting with Will/Do/Are/Is/Can to repair.
   - tell Hear's writer to write each step as "you" or a plain statement, never "I" or "my".
2. **Day 1 review notes:**
   - Hear's steps said one thing three times; the masterplan needs distinct moves in the reasoning.
   - Examine's "beginning" line flipped its meaning.
   - See's lines were clumsy, and every See feedback ended "Repent."
   - Do's three actions all began "Name One…".
   - "Sin reaches every part of life" repeated across stages.
   - The user's direction was narrower: the teaching lines and statements should be plain "grug" speech.
3. **The word bank mis-tags some words** (compromise files "and" and "but" as nouns, "grace" as a name).
4. **The app's Phases 2–5** in [docs/sermon-led-plan.md](docs/sermon-led-plan.md):
   - shared pieces and See on the phone;
   - the other five stages;
   - the day's rhythm (commitment, check-in, interactive day completion);
   - real people.
5. **Tests owed:** screen tests, `stage-beats`, `order-check`, and the scale-to-closing mapping.

## Before it ships

- **Settle the privacy wording for commitments.** Reflections never leave the phone. Commitments and check-ins will be kept on the server against the phone's anonymous account, for recap movies and a profile. The policy has to say so, and say that deleting the app loses that history unless a way to keep it is added.
- **Put back the privacy inventory's sections** (`shared-files/docs/privacy/data-inventory.md`):
  - interactive faculties finished (`plan_faculty_progress`);
  - sermon voice profiles (`sermon_voice_profiles`, never sent to the app), with each day's masterplan kept on the server.

## To bring it back

1. Move each file back to its path under the repo root (and `api/`).
2. Re-apply each `shared-files/` change against the code as it is then. Diff the copy against the file it came from; don't copy it over, since the live file will have moved on.
3. Restore the two API migrations under the next free numbers, and mirror them in `api/src/db/schema.ts`.
4. Device migrations:
   - version 12 created `plan_modes`, and version 13 drops it; both stay;
   - add a new migration recreating it;
   - add `plan_modes` back to `READER_TABLES`.
5. Reinstall `compromise@14.19.0` in `api/`, and `sharp` in the app if the formation scripts are needed.
6. Bump `PROMPT_VERSION`, restore `GENERATION_MASTERPLAN_ONLY` if wanted, and move ADRs 0044–0048 back to `docs/adr/`.
7. Run `security-reviewer` on the `src/core/api` and storage changes, as before.

## To delete it

Remove this folder and its entries in `tsconfig.json`'s `exclude`, ESLint's
`globalIgnores` (`eslint.config.js`) and `.prettierignore`.
