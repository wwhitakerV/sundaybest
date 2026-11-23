# ADR 0054 — RISE's pace quickens at the end; runs are versioned

- **Status:** Accepted
- **Date:** 2026-11-22
- **Deciders:** @wwhitakerv

## Context

Every RISE pair rose in the same five seconds (`RISE.riseMs`), so the sixth
question felt like the first: the run had no arc, and no edge to finish on.
The rise is also the scoring clock: time to spare is what's left of a pair's
rise when its final mark goes down. A kept run (`game_results.detail`, its
first version) stored only each mark and when it was made, and its time to
spare was worked out again from the constant whenever it was read. Changing
the constant would have changed every day already played: its score line,
its replay, and any comparison with it.

## Decision

- **A pace, not a constant.** `RISE.pace` gives each pair its own rise:
  `[5000, 5000, 5000, 5000, 4500, 4000]` (28.5s in all, still "thirty
  seconds"). The last two, a day's harder questions, rise quicker, so a run
  builds to its end. The practice pair keeps five seconds.
- **Each pair carries its rise** (`Pair.riseMs`, from `riseMsOf`). Everything
  that read the constant reads the pair's own: its position on the board,
  whether it can still be marked, the lock at the line, what a right answer
  keeps (`keptMs`), and the game's end.
- **Runs are versioned.** New runs are kept as version 2. A run's pace comes
  from its version (`runPace`): version 1 replays and scores at
  `RISE.legacyPace`, five seconds a pair, so a day already played keeps its
  score and board exactly. Both versions parse.
- **The run format moves to the `rise` entity** (`logic/rise-run.ts`). Home's
  game card now replays today's run too, and a feature can't import another
  feature (ADR 0017).

## Consequences

- A score made at today's pace and one made at the old pace aren't directly
  comparable on time to spare; scores (right answers) still are. A ranked
  leaderboard (not built) would compare like with like by day and version.
- Any future change of pace is a new version with its own pace, never an edit
  to an old one.
