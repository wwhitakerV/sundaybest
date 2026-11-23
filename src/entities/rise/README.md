# entities/rise

RISE — its questions, its daily schedule, its rules, and its board drawn.
Used by the game (`features/rise`) and Home's preview (`features/home`).

## The questions and the schedule

- **The bank** is `scripts/rise/questions.json`: each question's id,
  category (any — a new one needs no code), difficulty, two options, the
  right one, a one-line `fact`, and `conflicts` — questions that would give
  it away, never asked the same day.
- **`npm run build:rise`** checks the bank (`questionProblems`: two short,
  different answers; a short question), extends the schedule by whole cycles
  until it runs over a year, checks every day (`scheduleProblems`), and
  writes `data/rise-bank.json` and `data/rise-schedule.json`. It fails,
  writing nothing, rather than bend a rule. It runs with `api/`'s `tsx`.
- **A day** is six: easy, medium, easy, medium, medium, hard; at least four
  categories, none more than twice, never two in a row; nothing that gives
  another away (`dayProblems`). Its right answers sit three on the left and
  three on the right, never three running, never strictly alternating
  (`chooseSides`).
- **A cycle** asks every question it can once before any is asked again,
  the least-asked first, so new questions come in at once (`buildCycle`).
  Seeded, so a cycle is the same wherever it's built.
- **Only ever appended to.** A day in the schedule never changes, so every
  app version agrees on every day it knows. Fix a question's words in the
  bank; never delete one that's been scheduled.

## The game

Each pair rises in its own time (`RISE.pace`, carried as `Pair.riseMs`): the
last two quicker. `rise-surge` times the surge in each pair's last moments;
`rise-feel` the "+2.9s" spring and the sky's strength; `rise-pen` the
scripted pen Home's preview and walkthrough draw with; `rise-run` the kept
run (versioned: ADR 0054).

**The walkthrough** (`rise-tutorial`) is one pair played on two clocks — the
board's held while a fingertip paints over the wrong answer — and Home's
key art draws its pair and scribble from it. `ghostStroke` paints a mark on a copy of the board with the game's own brush,
for a coach to show as a ghost (`Balloon.ghost`, drawn but never a mark). `riseTimeAt` says when a
rising pair is centred at a height, for a coach that stops the board with
the pair in view. `riseKeyArt` (`rise-key-art`) is Home's key
art: a run under way — a missed pair's black mess, a saved one in the sky —
its third pair half a second from the line, scribbled over; with a bare twin
(the run is deterministic, so played again it's the same board) and the
stroke traced for the fingertip. `RiseStillBoard` draws any of them still — the
board, its question, the fingertip (`RiseFingertip`). `RiseSky` is the one
thing that paints RISE's sky: a gradient behind everything, full from its
top (down to `solidTo`), fading to nothing at the line (`fadeTo`), a shade
darker for each balloon saved (`saved`, eased one step, `motion.riseSky`).
Boards draw no sky of their own (`drawRise`), so there's nothing for it to
line up with; only a poster, one picture, draws its sky in. A live board's
count comes from `useSavedCount`; `RiseStillBoard` puts one behind itself
(`sky={false}` for a board laid over another). `isPracticeDone` says
whether RISE is learned: the practice round had, or a real day played.
`RISE_PRACTICE` is that round's three pairs, at `RISE_PRACTICE_PACE`. The
board counts strokes too short to mark (`events.shortStrokes`, a tap) so the
coach can say a tap won't count.
game card: one pair on a loop, on two clocks — the walkthrough's always runs,
the board's stops while a fingertip paints over the wrong answer and taps the
right one (no mark), then plays on at true speed to the line. Four captions,
leading with "Let the right answer rise."; a different mark each loop.

Worklets on the UI thread, in screen points (`logic/`): `rise-setup` (the
stage, a new game), `rise-balloons` (rising, strings), `rise-drift` (the
saved and the survivor, adrift as in space: depth, cruise, bounces;
`rise-contact` solves a touch — masses, spin, friction), `rise-paint`
(crossing out), `rise-damage` (bursts, paint, latex), `rise-step` (the
timeline, `advanceRise`, `replayRise`). The board is drawn in one Skia
picture a frame (`ui/draw-scene`), each balloon lit by a runtime shader
(`ui/balloon-shader`). A finished board becomes a poster to share — post or
story, the answers blurred — in `ui/draw-poster` (`useRisePoster`).
