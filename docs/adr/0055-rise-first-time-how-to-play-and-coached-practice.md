# ADR 0055 — RISE's first time: a coached practice, required once

- **Status:** Accepted
- **Date:** 2026-11-22
- **Deciders:** @wwhitakerv

## Context

RISE's twist — let the right answer rise by painting over the wrong one —
is the rule people bounce on when they don't get it. The first time used to
be a paragraph before Start and one practice pair prepended to the day's six,
played at full speed with nothing pointing at what to do; Home's card tried
to teach it with stepping stills. Neither made sure the move was understood
before a real day was spent.

## Decision

- **Two layers.** Home's card is key art that sells the moment before the
  line, with the rules stuck on it, and one button, "How to play", until
  RISE is learned. "How to play" opens the game straight into the practice
  round — even after it's learned, or with today's six played (the practice
  then ends on "See your result"). _Revised 2026-11-22:_ a four-page
  How to play tap-through was built first and dropped on the phone check —
  static pages taught less than doing, and the card already shows the rules.
- **The practice round is its own game,** not a pair in front of the day:
  three pairs (`RISE_PRACTICE`): the first coached to a right pick, the
  second coached to a wrong pick on purpose (so the splat is seen, and what
  it costs: the more that's wrong, the harder the questions are to see),
  the third unaided — never recorded as a result. "Play today's six" starts the day at once.
- **Coached by freezing the real board.** A pure reducer (`logic/coach.ts`)
  steps rising → paint → go → saved → alone → ready. The frame loop is held
  at a game time (`holdAt`) on the UI thread, so the freeze lands exactly,
  and frozen (`dt` 0) while the move is waited for; paint still lands, as
  the board already allowed. The coach moves on only on a real mark,
  telling a tap (a new `events.shortStrokes` count) and a wrong pick apart.
  It freezes the first pair whole and just under the question
  (`coachPaintAt`), the board in full colour — the dimmed spotlight and
  card first built were dropped as ugly — with the words large in the sky,
  a "draw any mark on the wrong one" sticker pointing at the wrong answer,
  and a ghost finger drawing a quick mark on it that the board paints with
  the game's own brush (`Balloon.ghost`, never counted as a mark).
- **Required once, remembered without a migration.** Reaching the end
  records the `rise-practice` moment in `moments_seen`. Anyone with a real
  day already played counts as having learned it (`isPracticeDone`), so no
  existing player is sent back through it. Until it's learned, the game
  opens straight into the practice every time.

## Consequences

- The engine's old prepended-practice path (a practice pair before the six,
  its mess swept away) is removed: `newRiseGame` takes questions and a pace.
- A first-timer's first game costs about forty seconds more. Leaving midway
  means the practice again next time.
- The coach is the pattern for teaching any later game: freeze, point, wait
  for the move, play on.
