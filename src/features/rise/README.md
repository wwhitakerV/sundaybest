# rise

RISE, the daily game: six general-knowledge questions, two answers each,
the same for everyone on the day. Each question's answers rise from the
screen's foot in balloons, and the player lets the right one rise by painting
over the one they think is **wrong** before it reaches the line — five
seconds a pair, the last two quicker (4.5s, then 4s), so a run builds to an
edge (`RISE.pace`, ADR 0054). The score is
right answers out of six; time to spare breaks ties.

- **Learning it**: there's no separate How to play. Arriving to learn RISE
  — every time until it's learned (`isPracticeDone`), and from Home's "How
  to play" (`?intro=how-to-play`, `parseRiseParams`) — the game opens
  straight into the practice round (`usePracticeEntry`,
  `logic/practice-entry.ts`). Home's card already shows the rules; the
  practice teaches them by doing. With today's six already played, the
  practice ends on "See your result" instead of "Play today's six".
- **The practice round** (`useCoach`, `logic/coach.ts`): its own game of
  three pairs (`RISE_PRACTICE`), required once before the first real day. The
  first is coached to a right pick: it rises until the pair is whole on the board, just
  under the question (`coachPaintAt`), and the board freezes there
  (`useRiseLoop` holds it exactly). The board stays in full colour — no dim,
  no card. The words are large in the sky (`CoachWords`): "Brick is the
  wrong one." A "DRAW ANY MARK ON THE WRONG ONE" sticker sits under Brick
  pointing up at it, and a ghost finger draws a quick, loose Z on it — the
  board painting it with the game's own brush (`ghostStroke`, `Balloon.ghost`,
  never counted as a mark), light enough that "Brick" still shows — on
  a loop (`GhostPaint`, `coachPointer`). It waits for a real mark — a tap is
  told it won't count, painting the right one is told to let it rise — then
  plays on to the line and freezes on the save: "Apple rose with +3.0s to
  spare.", "Next" at the foot. The second is coached to a wrong pick, on
  purpose: it freezes the same way, the ghost finger on the right answer
  under "MARK THIS ONE, JUST THIS ONCE" ("Now see a wrong pick."); marked,
  it plays on, the wrong one bursts black, and it freezes on the splat:
  "Steam got through. Its paint stays on the board. The more you get wrong,
  the harder the next questions are to see." The third goes unaided; then "You're
  ready." and "Play today's six", which starts the day at once. Reaching the
  end marks it done (`moments_seen`: `rise-practice`); nothing of it is kept
  as a result.
- **Splats**: each burst's big blot lands a little off the balloon's middle,
  a place of its own (seeded by the balloon, so replays match): bursts from
  the same lane overlap and cross rather than repeat (`burstBalloon`).
- **Crossing out**: a stroke of thick white paint across a balloon marks it
  once it's run 24pt; a tap or dab never does. Painting the other balloon
  moves the mark. Flecks fly off a quick stroke.
- **The line**: as a pair reaches it, the mark is final. The wrong one
  crossed out: it pops, and the right one rises on, turning green as it
  crosses, to float in the atmosphere for the rest of the game. The right
  one crossed out: the wrong one bursts in black paint and the right one
  pops too. Neither: both burst. Paint stays where it lands; torn latex
  catches on the line or lies on the floor. Nothing is ever cleaned up.
- **The atmosphere**: from the lock, the survivor is a body like the saved —
  rising on, the line a one-way floor under it — then adrift as in space:
  each at its own depth and pace, touching the others edge to edge and
  bouncing off them by its size, never passing through.
- **The end**: the board stays as the run left it, the score on a black
  panel over its foot. "What you learned" (three-quarters of the screen,
  its title in the serif, "03 / 06" opposite) is a page per question, swiped
  through, a slider's dots in their own band at its foot. Each page is a
  print advertisement: the fact, large, as its statement; the category and
  question in its foot. Behind the words the outcome is alive — the balloon
  with the answer and the time it kept on it, adrift — each page's coming
  in from the bottom, never the top, a place and a slant of its own
  (`drifterEntry`); or the red one, drifting, then bursting, its debris resting
  on the hairline. Its blot never lands on the words: they're kept clear
  (`Stage.keepClear`, measured from the page), the balloon waits to burst till
  it's clear of them, and big drops landing there are lost — small specks may
  still land. The sheet's one sky (`RiseSky`, as its `BottomSheet`
  `backdrop`) runs from its rounded top down behind the pages, which draw
  none — sized from the sheet's known height, never measured. The words can
  be selected as iOS selects, and a tap lets go. The balloon is in reach:
  held and dragged, thrown to ricochet off the page's edges, or stopped dead
  by a tap — and while it's held the page won't turn.
- **Share**: a sheet with the reader's own board as a poster at the top —
  the answers blurred past reading, the score and decision time on black —
  and two cards under it: a post (4:5, cropped to what happened: feeds and
  Messages) and a story (9:16, the whole board, full screen). A tap sends
  that one to iOS's share sheet with "RISE · DAY 001 · 5 of 6 · +13.6s to spare".
  Drawn on the phone; nothing leaves it until shared.
- **Time to spare**: each pair's rise is its clock (`RISE.pace`). A right answer
  banks what was left of it when its final mark went down — changing your
  mind costs — kept to the tenth, shown as it's won ("+2.9s" rising off
  the saved balloon); one that burst banks nothing. Summed:
  "+13.6s". More is better, as the score is, and it breaks ties between
  equal scores. "What you learned" shows each one's beside its mark (a dash
  for a burst) and, under a thick rule, the total.
- **Kept**: once a day, on the phone (`game_results`, game `"rise"`): the
  score, the decision time, and the run (`rise-run.ts`: question ids, the
  answers' order, the mark and when). A day already played is replayed from
  its marks to the board it left.

The day is the UTC day (`riseDayNumber`), so everyone has the same six at
the same time and a leaderboard would compare like with like. The phone's
clock decides it for now; a ranked leaderboard needs the server's clock and
the server scoring the marks (an ADR first — see docs/SETUP_CHECKLIST.md).

The questions, the schedule, the rules and the board are the `rise` entity
(`src/entities/rise`), which Home's preview also runs on demo pairs. The
bank is `scripts/rise/questions.json`; `npm run build:rise` checks every
rule and appends to the schedule — see `src/entities/rise/README.md`.

## The feel

- **The surge**: in each pair's last 1.5 seconds, a buzz builds from light to
  strong, its taps closer together as it grows (`surgeTicks`), and stops dead
  at the line, where the pop or burst lands (`surgeFeedback`, from
  `use-rise-reactions`). It plays whether or not a mark is down: it's the
  line's tension.
- **Release**: a black burst knocks the board side to side (`useBoardShake`,
  `motion.shake`; still under Reduce Motion); a saved pair's "+2.9s" pops to
  size and springs up off it (`gainLift`).
- **The atmosphere**: a faint cool sky over the line (`riseSky`), fading to
  nothing at it, a shade darker with each balloon saved. One `RiseSky`
  paints it, full bleed behind the header and the board, given the count
  (`useSavedCount`); the board draws no sky, so there's no seam to glitch.
- **Runs** are version 2 at today's pace; a version 1 run (every rise five
  seconds) keeps its score and replays as it was (`runPace`, ADR 0054). The
  run format is the `rise` entity's (`logic/rise-run.ts`): Home's card replays
  today's run too.
