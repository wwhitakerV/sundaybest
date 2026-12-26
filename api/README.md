# SundayBest API

Production-oriented REST backend for SundayBest. This workspace is intentionally separate from the Expo package so server dependencies never enter the mobile bundle.

## Stack

- Node 24 + TypeScript
- Fastify 5
- PostgreSQL
- Drizzle ORM schema + committed SQL migrations
- Zod request/response contracts
- Apple App Attest verification via `node-app-attest`
- JOSE-signed short-lived access JWTs + rotating opaque refresh tokens
- PostgreSQL-backed generation queue and a separate worker process

## Local start

```bash
cd api
cp .env.example .env
docker compose up -d postgres
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

In a second terminal:

```bash
cd api
npm run dev:worker
```

The API listens on `http://localhost:4100` by default. This repo maps the Docker PostgreSQL container to host port `5433` (`5433:5432`) so it does not collide with the existing Postgres.app instance on host port 5432. Keep `DATABASE_URL=postgres://sundaybest:sundaybest@localhost:5433/sundaybest` in your local `.env`.

### Development session

Expo Go cannot mint App Attest credentials for the SundayBest bundle. With `NODE_ENV=development` and `DEV_SESSION_ENABLED=true`, `POST /v1/dev/session` creates an anonymous development install and returns normal access/refresh credentials. Supplying the same `installationId` reuses the same anonymous user, which lets a physical Expo Go install survive reloads without manufacturing a new user. This endpoint is not registered in production and production startup rejects `DEV_SESSION_ENABLED=true`.

## Mobile integration

The API paths and response shapes match `src/core/api/contracts/*` and `src/core/api/sundaybest-api.ts` in the repo root. User identity, settings, plans, progress, Daily Study, Quick Check, sermon discovery, and generation are API-backed through TanStack Query. Phase 5 adds an explicit SQLite/SQLCipher resource cache plus an ordered idempotent mutation outbox for offline study progress; private reflection answers remain device-only and never enter the outbox.

The API uses `X-Client-Timezone` (IANA timezone, e.g. `America/New_York`) to enforce daily plan pacing. The mobile transport sends this automatically. For a physical iPhone in Expo Go, point `EXPO_PUBLIC_API_URL` at the Mac's reachable Bonjour/LAN host (for example `http://Walters-MacBook-Pro.local:4100`).

## App Attest

Set `APP_ATTEST_TEAM_ID` and `APP_ATTEST_BUNDLE_ID` to the values registered with Apple. Development-signed iOS builds need `APP_ATTEST_ALLOW_DEVELOPMENT=true`; production should set it to `false`.

The server verifies attestation objects, stores the attested public key, verifies assertions, and enforces the monotonically increasing App Attest counter. One-time challenges are hashed in PostgreSQL and consumed exactly once. High-value mutations (account deletion plus plan generation/retry) bind the assertion to the HTTP method, path, and canonical request body, so a valid assertion cannot be reused for a different request.


## Production environment gates

`NODE_ENV=production` fails startup when development App Attest certificates or development sessions are enabled, when Supadata / plan-generation providers are missing, or when any configured external provider uses plaintext HTTP. Keep all provider credentials server-side; none belong in the Expo `EXPO_PUBLIC_*` namespace.

The server trusts no forwarded proxy hops by default (`TRUST_PROXY_HOPS=0`). Set the exact hop count only when deployment topology requires it.

## External content providers

YouTube discovery, metadata, and transcripts are routed through Supadata. Set this only on the API/worker process:

- `SUPADATA_API_KEY` — required for live YouTube search/resolve/transcripts
- `SUPADATA_BASE_URL` — defaults to `https://api.supadata.ai/v1`

The worker uses Supadata's universal `/transcript` endpoint in `auto` mode and handles both immediate transcript responses and asynchronous transcript jobs. Transcript segments are persisted once per sermon, so regenerating or sharing the same sermon does not spend another transcript request unless the local transcript is absent. Search uses `/youtube/search`; single-video metadata uses `/metadata`. A pasted link to a sermon whose details were fetched in the last week is answered from the database without calling `/metadata`. A search term asked in the last day is answered from the videos Supadata returned the first time (`sermon_searches`: the term and video ids, never who searched; rows older than a day are deleted on the next search).

OpenAI plan generation is direct and staged: a plan call, then one call per day, then one quiz call per day, each verified before the next (see `docs/adr/0020-staged-plan-generation.md` and `docs/adr/0040-faithful-exposition.md`). Every step writes in one voice and short rules (`src/generation/prompts/voice.ts`): in the pastor's own tone, never adding Scripture or ideas, never leaving out what the sermon gives, and never quoting the sermon: readers reach its real words through the video, and each day's clip is worked out from where its points are made (see `docs/adr/0042-no-sermon-quotes.md`). `npm run generation:attempts [generationId]` prints every call: its step, outcome, reason and tokens, including how many input tokens OpenAI billed at its cached rate. Before any model call, a transcript that barely names or reads Scripture fails the plan with `unsupportedSource` (see `docs/adr/0022-plans-need-scripture.md`). Then one small faith check (`src/generation/faith/`, once per sermon, kept on `sermon_sources`) refuses a video that clearly isn't Christian preaching; a device that has five different videos refused in a week has its builds fail at once with `paused` until the oldest is a week old, and is warned from its second (see `docs/adr/0060-plans-only-from-christian-sermons.md`). `GET /v1/sermons/discover` gives New Plan's landing: up to six trending search terms (only whole words of a sermon judged Christian and built into a plan, searched by three or more people this week; the searcher kept only as an HMAC keyed from `JWT_SECRET`) the gallery — every sermon on offer (judged Christian, with a thumbnail, a transcript not known to be unavailable, and never refused), newest first, up to 500 — and the ids of the twelve most built into finished plans; sermons stored before the faith check were vouched for by migration `0022` (see `docs/adr/0061-discover-on-new-plan.md`). A request for the same sermon and length as a finished plan copies that plan instead of generating, dropping its quizzes or writing only the quizzes as Quick Check requires, while a reader asking again for a sermon they already have gets a second plan, written fresh — never copied from their own — unless one is still building, which opens instead (see `docs/adr/0021-reuse-generated-plans.md` and its amendment). A plan whose sermon and length another reader's build is already writing waits for it (looking again every 15 seconds, for up to five minutes) and then copies it. Plans of a new sermon built at once fetch its transcript once. A plan's title is its sermon's own, found once per sermon by a small title step in the video's title (its own words, in Title Case, with its series and part), else the video's title as it is; `npm run titles:backfill` titles sermons already stored — a dry run unless `--write`, `--limit N` (50), `--out page.html` (see `docs/adr/0043-sermon-titles.md`). Once a plan is ready it's told back as a story for the app's "What you covered" (`plans.story`), in a plain, casual voice of its own rather than the pastor's, a short screen to a line (lines joined with "\n" in the same fields; a sentence may carry on to the next): three to twelve lines per day reteaching what it taught, as many as an idea needs, the first saying what it was about, each naming what it's about, one to five for its big idea, an anchor passage of one to three verses from its own passages (its words from the bundled BSB, never the model's), one to four closing lines, and a question with three to five things to carry from the plan (`carry`, each tied to a day). It's written from its About this plan and each day's Read by one small call at high reasoning (`src/generation/story/`), checked in code (every day told, each part ending its sentence — no fragments, ellipses or two sentences to a line — at most 79 characters a line, no summary words or stock church phrases, no sermon quotes, the anchor inside the plan, the options' count and days) and asked again up to three times; a story that can't be written leaves the plan ready with none, and a copied plan keeps its source's story. `npm run stories:backfill` writes stories for plans already stored: `--plan "Title words"` (repeatable; stops when a name matches more than one plan), `--id <uuid>`, or `--missing` (`--limit N`, 50) — a dry run that prints each story unless `--write` (see `docs/adr/0059-what-you-covered-the-plan-as-a-film.md`). Another length of a sermon keeps the points, title, speaker and About this plan of its first finished plan (`sermon_inventories`) and only divides the points into days; days and quizzes are still written for each length (see `docs/adr/0041-kept-sermon-points.md`). `POST /v1/plans/:planId/reset` takes a plan back to not started for the reader — progress, steps and quiz attempts cleared, its content untouched — and returns the plan's reflection ids so the app can clear the answers it keeps on the phone. Accepted steps are kept in `generation_steps` until the plan is published, so a retry resumes where the last run stopped; bump `PROMPT_VERSION` in `src/generation/prompts/version.ts` whenever a prompt change should produce new plans. Set `OPENAI_API_KEY` in the server/worker environment. `OPENAI_MODEL` defaults to the V0 model, `gpt-5.6-luna`; `OPENAI_TIMEOUT_MS` defaults to 180000 and `OPENAI_MAX_COMPLETION_TOKENS` to 24000. The SDK has no automatic retries; the existing job queue owns bounded retries.

The remaining optional/required provider boundaries are:

- `PLAN_GENERATION_PROVIDER_URL` — optional explicit override for deployments using a generation gateway; leave blank for direct OpenAI
- `BIBLE_PROVIDER_URL` — optional licensed gateway for NIV, ESV and NLT; BSB and KJV are bundled (`data/bible/`, `src/bible/`) and need no provider
- `TRANSCRIPT_PROVIDER_URL` — optional override if a deployment intentionally uses a custom transcript gateway instead of Supadata

All provider responses are validated before persistence. Missing OpenAI configuration fails generation instead of silently creating fixture content. `DEV_PLAN_GENERATION_ENABLED=true` explicitly enables the deterministic fixture generator only outside production.

Read [PIPELINE_SETUP.md](PIPELINE_SETUP.md) for installation, live verification, changed files, and the Bible gateway requirement.

## Data rules enforced server-side

- anonymous install owns a user identity; future account linking can attach to it without changing the user ID
- reusable plan content is separate from per-user enrollment/progress
- future days are visible but cannot be studied until their scheduled local date
- earlier days must be complete before a later day is studyable
- `Read → Scripture → Reflect → Pray` is enforced in order
- when Quick Check is enabled, the day cannot complete until the quiz attempt is complete
- Quick Check cannot start before Pray
- reflection answers are intentionally absent from the server schema
- user identity comes from the access token, never a client-supplied `userId`
- mutable endpoints require `Idempotency-Key`
- plan-creation request keys are also stored on generation rows so a process crash cannot create duplicate plans on retry
- answer keys are never returned with unanswered quiz questions
- generated sermon quotes must be found in the source transcript before publish
- generated Scripture references need a named reference/chapter in the transcript and must have text in every bundled translation before publish
- generated OpenAI Scripture citations and sermon-source quiz answers include exact source evidence that is checked and removed during mapping
- quote clips require usable source timing and stay within the transcript/video bounds
- day count, day order, Quick Check setting, one-correct-answer keys, distinct choices and non-repeated question/reflection prompts are checked before publication
- each Quick Check has 7–10 questions with exactly four choices
- About This Plan (overview, Scriptures referenced, key takeaways) is generated with the plan, stored on `plans.about`, and returned only on plan detail; its Scriptures are exactly the days' passages, in day order, never a list of their own (ADR 0052)
- missing captions, unavailable sermons and missing provider configuration fail the generation at once instead of being retried automatically
- generated quizzes use translation-neutral multiple choice; verse-completion generation is rejected until a translation-specific source is available
- the plan step inventories every point the sermon makes, each with its own words from the transcript; every point lands on exactly one day, and every chapter the sermon names is read on some day — as its passage, or one of the other passages it reads (`alsoReferenced`, stored in `plan_day_scriptures`), each with its verses: a chapter named alone is read whole when it has 12 verses or fewer, else the verses the sermon points to (whole when it points to none); the final check fails a plan that leaves one out (ADR 0052)
- each day's title and its summary are written together by the plan step: the summary, one short line under the title on Plan Detail, says what the title means; it is never the sermon quoted, and older days have none
- no Scripture is added: days carry only passages the sermon names (`supportingScriptures` stays empty for new plans)
- each day's Read must cover every point its day carries; words attributed to the speaker or "From the sermon" must be in the transcript; the speaker's name is kept only when the transcript or the video names them

## Database changes

`src/db/schema.ts` is the application schema. `drizzle/*.sql` is the committed migration history.

For a new schema change, update `src/db/schema.ts`, add a new numbered SQL file under `drizzle/`, review it, then run:

```bash
npm run db:migrate
```

`npm run db:push` is available only for disposable/local schema iteration. Never use push as the production migration mechanism, and never edit an already-deployed numbered migration.

Study steps record in any order, and Reflect is optional (ADR 0053): a day's
`completedSteps` can skip one (`[read, scripture, pray]`). Ship the app whose
contract reads that with or before this API; older builds reject it.

`0018_reading_papers.sql` is one-way: it folds the six reading papers into four (white → cloud; ivory, sepia → cream; dusk → night). Deploy it together with the API that knows the four, and snapshot `user_settings(user_id, reading_paper)` first in any shared environment. Older app builds can't read `cloud` or `strato`.

## Provider contracts

### Transcript gateway

`POST TRANSCRIPT_PROVIDER_URL`

Request contains sermon metadata. Response:

```json
{
  "language": "en",
  "kind": "captions",
  "segments": [{ "startMs": 0, "endMs": 3200, "text": "..." }]
}
```

### Plan-generation gateway

`POST PLAN_GENERATION_PROVIDER_URL`

Receives sermon metadata, timestamp-aware transcript text, raw transcript segments, plan length, and whether Quick Check is enabled. It returns the generated content graph, including `about`, defined by `generatedPlanSchema` in `src/generation/schema.ts` (also re-exported from `src/providers/plan-generation-provider.ts`). A gateway must return real provider metadata and satisfy the same grounding and structural checks.

### Bible gateway

Used only for translations that are not bundled (NIV, ESV, NLT), and only once they are licensed. BSB and KJV are served from `data/bible/` in memory, with no network call or database row.

`POST BIBLE_PROVIDER_URL`

```json
{ "reference": "John 3:16-18", "translation": "NIV" }
```

Response:

```json
{
  "reference": "John 3:16-18",
  "translation": "NIV",
  "provider": "licensed-provider-name",
  "providerVersion": "optional",
  "cacheAllowed": false,
  "verses": [{ "number": 16, "text": "..." }]
}
```

If `cacheAllowed` is false the server returns the passage without persisting copyrighted text.

## Production traffic controls

The app server owns authentication and domain authorization. Production should still sit behind a TLS reverse proxy/WAF, but the API now also has a bounded in-process fixed-window limiter as a backstop if the edge rule is bypassed or misconfigured.

Configure the proxy boundary precisely with `TRUST_PROXY_HOPS` (`0` means Fastify is directly reachable). Do not set a larger number than the real proxy chain: `request.ip` is the rate-limit key, and trusting extra forwarded hops lets a client spoof it.

The default one-minute buckets are:

- general API traffic: `RATE_LIMIT_DEFAULT_MAX=240`
- session/App Attest bootstrap: `RATE_LIMIT_AUTH_MAX=30`
- sermon search/resolve: `RATE_LIMIT_SEARCH_MAX=60`
- plan generation/retry: `RATE_LIMIT_GENERATION_MAX=12`

`RATE_LIMIT_WINDOW_MS` changes the shared window. These limits are per API process, not a replacement for a distributed edge/WAF limit. Product-specific per-user generation quotas are intentionally not hard-coded because pricing/entitlement rules have not been defined yet.

Automatic Fastify request logging is disabled. Completion logs use the matched route template (for example `/v1/sermons/search`) rather than the raw URL, so sermon search text in query strings is not written to logs. `/v1/*` responses also send `Cache-Control: no-store`.

## Health

- `GET /health/live` — process is alive
- `GET /health/ready` — process can query PostgreSQL

Run the API and open `http://localhost:4100/docs` for the canonical interactive Swagger surface, or `GET /openapi.json` for the generated OpenAPI document. See `src/docs/architecture.md` for the data-flow decisions.

## Managing our plans

"Try one of ours" in the app lists the plans marked as ours (`plans.visibility =
"sample"`). While developing, manage them at **http://localhost:4100/dev/admin**
(or the API's `PORT`):

- **Add:** paste a YouTube sermon link, pick its length and whether it has a
  Quick Check. The plan is generated like any other, so the worker must be running
  (`npm run dev:worker`). It shows in the app once it's ready.
- **Remove:** it leaves "Try one of ours"; anyone already studying it keeps it.
- **Review:** any recent plan, or any of ours once ready, opens its review
  (`/dev/admin/review?plan=…`): the sermon's points, then each day's Read,
  Scripture, reflections and prayer.

It exists only when `NODE_ENV` isn't production and `DEV_SESSION_ENABLED` is on,
and it answers only requests from this machine. Our plans belong to one users
row, "SundayBest (our plans)", made the first time one is added.
