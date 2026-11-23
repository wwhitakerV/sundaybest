# Devotion clip plan — every day opens with Sunday's sermon

**Status:** saved 2026-11-22, not started. Build only when the user says go, then
plan it in plan mode, screen by screen.

## Why

The sermon should be something the reader can watch, not only something a plan
was made from. That's for enjoyment and for coming back. A sixth "Hear" stage
was considered and dropped: six stages don't fit Plan Detail without scrolling
on smaller iPhones. A row is about 80pt; the room for stages is about 320pt on
an SE, which already scrolls with five, about 430pt on a 15 or 16, and about
510pt on a Pro Max. Putting the clip at the top of Devotion gives the same
"hear, then go deeper" order and keeps five stages.

## What the reader gets

### Devotion page (stage I)

```
 ┌───────────────────────────┐
 │   ▶  (sermon, 16:9)        │   tap to play, never autoplays
 └───────────────────────────┘
 3 MIN · FROM SUNDAY'S SERMON
 The God who sees               the day's title, as now
 One-line summary
 ─────────────
 Reading…
```

- A 16:9 player at the top of the page, showing the sermon's artwork until it's
  tapped. It plays only when tapped, never on its own: sound would surprise
  people, and the reader stays in control.
- Under it, in tracked capitals, how long it runs and where it's from
  ("3 MIN · FROM SUNDAY'S SERMON"). Then the day's title, its summary and the
  reading, as today.
- **At the clip's end** it pauses, about 2s past the estimated end (clip ends
  are approximate, not exact), and offers **Watch again** and
  **Keep watching**. Keep watching plays on into the full sermon.
- **It gates nothing.** Landing on Devotion still completes it (ADR 0053); the
  clip is an invitation, not a requirement.
- **A day without clip timing** (`sermonClip` null) shows no player. The page
  opens on the title, as it does now, never on an empty frame.

### Plan Detail (optional)

The Devotion row's main line could carry a small grey cue, such as
"▶ 3 min from Sunday", so the sermon shows from the overview without adding a
row. Decide its wording and placement in the screen-by-screen pass.

## Data that already exists

- `dayReadingSchema.sermonClip` (`{ startSeconds, endSeconds | null }`) is in
  both contracts (`api/src/contracts/plans.ts`, `src/core/api/contracts/plans.ts`).
  Today it comes from the outline's timestamps.
- The sermon's YouTube video and artwork are already on the plan (`sermon`).

## Decisions needed before building

1. **YouTube and the no-tracking rule.** Either embed YouTube's player in the
   app (privacy-enhanced `youtube-nocookie.com`, but still Google's player and
   its requests) or open the clip in the YouTube app or Safari at the start time
   (no third party inside the app). Either way, record the choice in a new ADR
   against AGENTS.md's "No tracking — no third-party telemetry". The privacy
   policy pages may need a line too.
2. **Clip quality.** The outline timestamps are rough. The parked AI clip
   method (`legacy-interactive-mode/docs/sermon-led-plan.md`; memory
   `sermon-led-experience`) chose far better moments:
   - numbered, timed sentences;
   - the model picks the start and end lines;
   - a bounded editor pass;
   - Supadata timing, anchored on the next segment's start.

   Do we revive it for the Devotion clip in generation?

3. **Player style.** Its frame and corners (a `feature` card's 32, or the art's
   edge as in About this plan), where Watch again and Keep watching sit, and
   whether the clip's length shows before it plays.

## Constraints that still hold

- No sermon text quotes. The sermon is reached only as video, by timestamps.
- No streaks, points or confetti.
- No animation unless directed. Nothing changes when pressed.
- Before choosing a player package, check SDK 58's docs and confirm it runs in
  Expo Go (the user develops in Expo Go).
- Any side-effect SDK (the player, opening links) goes in `src/core`.
- Generation changes (decision 2) touch `api/`. Contract changes touch
  `src/core/api/**`, which needs plan mode first and `security-reviewer` after.

## Later, on top of this

- A full sermon page, reached from About this plan, where the art already sits
  "where the sermon will play".
- ▶ moments in the Quick Check's explanations, jumping to where the sermon made
  the point.

## Order of work, once approved

1. Decide 1–3 above; write the ADR for 1.
2. Plan mode, screen by screen: the Devotion page, then the Plan Detail cue.
3. Tests first for the pure parts: whether a day shows a player, the clip's
   length label, and the end-of-clip state.
4. Build the player wrapper in `src/core`, the view in the plans slice, and
   wire it into the Devotion step.
5. If decision 2 is yes: the generation change and its API tests.
