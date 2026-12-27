# ADR 0059 — What you covered: the plan told back as a film

- **Status:** Accepted
- **Date:** 2026-12-03
- **Deciders:** @wwhitakerv

## Context

"What you covered", under the plan on Progress, went nowhere. Progress's rows
already show the numbers: passages, reflections, Quick Check. A page that
listed them again would add nothing, and an interactive planet to explore was
judged gamified. What the reader should get from it is the feeling of what
they've done, the way a year in review does.

Reflections can't carry it either. They're the least-used part of most Bible
study apps, so a film built on them would be empty for most readers.

## Decision

- **A short film that plays by itself**, about 30 seconds, full screen over
  Progress: an overlay inside Progress itself, never a route (round 6). It
  opens out of Progress's own planet and closes back into it. It's built for any plan: part-way through
  it ends on how far in they are, with no push to go on; finished, on the
  plan's closing line.
- **Colour fields and typing.** Every scene is a field of colour, each with
  its own ink, all in the theme (`getFilmTheme`):
  - SundayBest red, and a lighter red (`filmRedLight`);
  - an evening blue (`vesper`);
  - folio cream;
  - white for the end card.

  Each scene's words type in with Home's ribbon, now shared (`src/ui/ribbon`).
  The next colour washes out from the middle (`WashCircle`), never a cut.
  `DisplayTitle` gains `film` and `filmLine`, drawn at their own size so a
  scene never reflows.

- **The planet only as bookends.** It's where the film comes from and the
  card it ends on, in the middle of the screen, on white as Progress is, so
  its look never changes for the film. It's Progress's own planet, drawn over
  the film, so there's only ever one (two broken-open planets drawn at once
  brought the app down). A whole one spins as the film opens; nothing is
  carved on it, and it isn't tapped, while the film plays.
- **One clock.** Everything reads one Reanimated time value
  (`useFilmClock`), so a finger held anywhere holds it all. Pulling down
  closes it back into the planet (round 5), and there's also an X. Under
  Reduce Motion nothing washes or types, and the scenes still move on in turn.
- **A soft beat** marks each scene's arrival: `beatFeedback`, our module's tap
  at 0.25. Letters typing make none here; 30 seconds of ticks is too much.
- **The story is written when the plan is made** (to come). That means a line
  per day for what it added, the big idea, the anchor passage and the closing
  line (`PlanStory`), written from About this plan and each day's Read. Until
  then:
  - **Development builds** tell every plan with a hand-written sample
    (`data/sample-story.ts`), marked "SAMPLE STORY" on screen.
  - **A build for readers** tells what every plan already has: how often they
    showed up, the books they read, Quick Check. Plans made before the story
    keep this simpler film.
- **Their own words** get one quiet scene, on cream: their longest
  reflection, under its question, typed slower. It appears only when there's
  something written.

## Consequences

- `buildFilm` and `filmTimeline` (`src/features/progress/logic`) decide every
  scene and every timing, and are tested without the screen.
- What a plan gathered (`planGathered`) moved to `@/entities/plan`, as both
  Plan complete and the film count it.
- Home's welcome types through the shared ribbon, with its tick passed in
  (`onLetter`), since `src/ui` can't reach `core`.
- **Each plan's story** (2026-12-03) is written by the API once the plan is
  ready (`api/src/generation/story/`, `plans.story`, migration 0019). It's
  one small call from the plan's About this plan and each day's Read,
  checked in code:
  - a line for every day;
  - short lines;
  - no sermon quotes;
  - an anchor of one to three verses inside the plan's own passages.

  The anchor's words come from the bundled BSB, never the model. A story that
  can't be written leaves the plan ready with none, and a copied plan keeps
  its source's. The app reads it as `story` on the plan (null for plans
  without one, and for ones cached before it existed) and tells the film
  with it; "SAMPLE STORY" shows only when development falls back to the
  sample. `npm run stories:backfill` writes stories for existing plans.
  The story is written after the build's own record is closed, so a worker
  stopped mid-story leaves the plan ready without one; the backfill
  (`--missing`) is the way back. A reader who opened the plan before its
  story was written sees it once the plan refreshes (the app keeps a plan
  for five minutes, and refreshes it as the app returns to the front).

- **Round 3** (2026-12-04):
  - **The film's own voice.** The story step no longer speaks in the plans'
    pastor voice. It tells the reader back what they went through as someone
    who cares about them would: warm, gentle, personal rather than clever,
    in two or three plain sentences a day, one connected story start to
    finish. Code turns down days that all open the same way, and a short
    list of words that make it read as a summary ("embraced", "journey",
    "surrendered"…). The step thinks at high reasoning, and
    `STORY_VERSION` is `sundaybest-story-2`.
  - **A question at the end.** The story ends on a question that sums up
    the plan and three to five things the reader could carry from it, each
    tied to a day (`carry`, its option ids made by code). The film waits on
    it (`waitAt`) until the reader keeps what they picked or says "Not
    now"; the end card lists what they kept. The picks are the reader's own,
    so they live only on the phone (`plan_carries`, cleared with the plan's
    reset and with the phone's data), in the words picked: a story written
    again simply leaves old picks unmatched. Stories written before the
    question have none, and the film asks nothing.
    **Removed 2026-12-26.** What a reader picked was shown once on the end
    card and read nowhere else, and Progress has no room to show it, so the
    question went: the film ends on its closing and the end card. Stories
    stopped being asked for one (`sundaybest-story-6`); both contracts drop
    the question stored with older stories; the phone's `plan_carries` table
    is dropped (device migration 19).
  - **One screen a day.** Each day done is its own scene, the colours
    alternating, in a type role for the story (`filmStory`). Days still
    ahead aren't shown.
  - **Colour on the clock.** Scenes used to change through React, so each
    new colour was mounted after its time and popped in part-grown, and the
    scene before was rebuilt under it. Now each scene is drawn in its own
    keyed place (`SceneSlot`) — the one before, the one on screen, and the
    next, mounted ahead and hidden — and its wash starts on the UI thread
    on the very frame its time comes. The close and bars are drawn once in
    each of the film's colours and crossfade on the clock as a colour
    reaches the top (`chromeWeight`); only the status bar, which iOS can't
    fade, still changes through React.

  - **It opens with iOS's zoom** (round 4; its zoom replaced in round 5,
    the rest kept). The old opening, a white sheet
    rising over a white Progress, couldn't be seen, so the film just
    appeared. Worse, the first open showed its load: Progress's planet
    went, a blank white waited on the phone's picks, and the film's planet
    was made late and stuttered in. Now:
    - Your story is a zoom link (`Link.AppleZoom`). The film is a plain
      push, like Weeks, and the planet's room is where the zoom lands
      (`Link.AppleZoomTarget`), so the button grows into the planet.
    - The opening is simply there (no rise, no fades), and the planet is
      drawn from the first frame, so the zoom carries it in.
    - Each plan's picks are read at launch (`planCarryQueryOptions` in
      `LaunchWarmup`), so the film never waits on the phone.
    - A slow frame moves the clock on by at most one frame, so the planet's
      first drawing slows the film rather than skipping it.
    - iOS owns closing: pulled down, the film shrinks back into the button.
      A finger held anywhere still holds it, by a gesture that never takes
      the touch from iOS. The film's own drag to close is gone.

  - **It opens out of the planet** (round 5). iOS's zoom only grows from
    what's tapped, as one picture: the whole film squeezed out of a small
    pill, the planet and the colour unable to move apart. So the film draws
    its own way in and out, over a live Progress again (a transparent
    modal, unanimated):
    - The planet opens it, as Your story does: a tap on the disc itself,
      kept from VoiceOver, since the button is there for it.
    - **A still keeps one live planet.** At the tap, Progress takes a still
      of its planet's canvas (`makeImageSnapshot`) and hands it over with
      the clock it turns by (`planet-handoff`). The film
      shows the still on its first frame, and Progress takes its own off
      the page in that render. The film's live planet is made behind the
      still, turning on the same clock, and the still fades off it once
      it's drawn (`PlanetStill`, `onReady`). Closing hands a still back the
      same way. Two live planets are never drawn at once, and the planet
      never blinks or jumps.
    - **Who lets a still go.** Each still is marked with the page it came
      from, and a page never takes its own. The page that takes one owns
      it, and its `PlanetStill` lets the image go as it leaves the screen,
      never while it's drawn. The store lets go only of a still nobody took.
    - **One film at a time.** A second tap before the film is up opens no
      second film, and a film draws its live planet only while it's the only
      one open (`useFilmAlone`).
    - **In** (`enterMs`): a white veil comes over Progress (`FilmVeil`)
      while the planet stays where it is and breathes once
      (`entranceBreath`). The plan's name rises in with the bars and the
      close, a beat lands, and every colour after it blooms out of the
      planet (`WashCircle`'s `origin`, `washReach`).
    - **Out** (`leaveMs`, from the X, the end card or a pull down): the
      words go, the colour is drawn back into the planet as it comes back,
      and the veil lifts off Progress (`leaveSteps`, `useFilmEntrance`).
    - Under Reduce Motion each step is simply there, and it closes at once.
    - _Replaced by round 6:_ the still, its store and the route are gone.

  - **One planet, a spin and a flood** (round 6). A still hid the swap, but
    it was still a swap: the film was its own page and needed its own
    planet. Now the film is an overlay inside Progress, and the planet is
    never copied:
    - **Layers.** Progress draws its planet over its own page, in the place
      its room reports (`ProgressPlanet`, `measurePlace`); the room in
      `PlanFeature` is kept empty for it. The film (`FilmOverlay`) is drawn
      between the page and the planet. Those siblings never change order,
      so the planet is never made afresh: it's the same object from
      Progress into the film and back. Two planets can't exist at once,
      so nothing guards against it any more.
    - **The stage.** Progress keeps the film's clock and closing as shared
      values (`useFilmStage`). The film sets them; the planet reads them for
      its spin, its breath, its fade under the story's colour and its
      return.
    - **The spin.** A whole planet spins as Day complete's does the moment
      it's tapped (`tapSpinSpeed`, `motion.film.spin`): quickening, one fast
      turn, slowing. It runs on the tap's own clock (`FilmStage`'s
      `sinceTap`, real time from the tap), never the film's, which only
      starts once the film's built and moves at most a frame at a time on a
      slow frame — that made the flood start late and run slow. A
      broken-open planet doesn't spin. (Waiting for the spin before the
      flood felt slow to start, so they now begin together.)
    - **The growth.** From the tap, any planet grows slowly a fifth larger
      (`planetGrowth`, `motion.film.planetGrow`), eased, done as the spin
      ends, and held through the film. It shrinks back as the film closes,
      so nothing snaps when the film's gone. (A quick breath, swelling and
      settling, read as a bounce.)
    - **The flood** (`FilmFlood`, `motion.film.flood`). It's drawn by
      `FilmOverlay` on its first frame, on the tap's clock, and the film's
      many parts are made a frame later, so nothing holds it back. From the tap, the
      film's first colour pours out of the planet, from just inside its
      edge so it shows on the first frame, past the screen's furthest
      corner by the spin's halfway (1.1s), so the spin slows on white. It's
      a Skia circle whose edge wavers a little (`floodOutline`), so it reads
      as colour, not a disc, and covers the page round the planet first.
      Closing draws it back into the planet. It replaces the white veil.
      (Flooding in from the screen's edges was tried: a circle starts off
      screen, so nothing shows at first, and a shape from the edges reads
      as a rectangle. Out of the planet is how every later colour moves.)
    - **The plan's name** then types in at the foot of the screen as the
      story's lines do (`RibbonText`, centred, the story's size, in ink),
      and the planet's held once it's written.
    - **The tab bar** steps away as the film opens, with the flood, and comes back as it's
      drawn back in (`useHideTabBar`). There's no route: Progress never leaves
      its tab, and the film's closing is all it has to undo.
    - **Your story** is plain words in ink with Play, no pill
      (`CompactButton`'s `plain`). The planet opens the film too, so the
      button only captions it. A whole planet is drawn 6pt larger and 6pt
      lower, into the air the pill needed.
    - Under Reduce Motion nothing spins or floods; it's simply there, and
      it closes at once.

  - **Tapped through, as a story** (round 7, 2026-12-06):
    - A tap on the right goes on to the next scene at once, even mid-typing,
      and it always plays from its start, even one seen before. One on the
      left third goes back to the scene before simply there, written, with
      no wash or typing, to be read again; its hold runs from there
      (`filmStep`, `useFilmGestures`). Back from the first scene does
      nothing; the question and the end card leave their taps to their own
      buttons (`tapsMoveOn`), and a tap along the top is left to the bars
      and close.
    - A touch held a quarter-second means "don't move on yet": the scene's
      writing finishes, and then nothing moves, its bar and countdown held
      (`heldAt`). Let go, the countdown goes on from where it stopped. A
      quicker touch is a tap. Pulling down still closes it. (Freezing the
      writing mid-word, as a story freezes its video, left half a sentence
      to stare at.)
    - **Every scene is held 2.5 seconds once it's all written**
      (`holdMs`, `writtenAt`): the opening's name and each day alike.
    - **The planet's top is pinned.** It grows downward from where it sits
      on Progress (`transformOrigin: "top"`), and each colour comes out of
      the grown planet's middle (`grownPlace`).
    - **Bars that read on white.** On the white field the bars are black
      over a faint black (`textInactive`), not over the page's dark grey,
      which a black fill couldn't be told from. On the colours they're the
      colour's own ink, as before.
    - **Smooth taps.** Taps stuttered: each one built a new scene (a few
      hundred animated letters) on the frame its colour began to bloom,
      every letter of every built scene restyled itself every frame, and a
      busy frame slowed the clock into slow motion. Now:
      - two scenes are kept built ahead of the one settled on screen, and
        nothing new is built until a colour has finished blooming
        (`sceneBuilt`, `useSettledScene`);
      - a line's typing holds still before it starts and once it's written
        (`ribbonAt`), and Reanimated skips a value set to what it was, so
        letters only work while they're landing; a landed letter is left
        flat, with no 3D transform on it (`letterPose`);
      - the clock keeps real time through a slow frame, only a long gap
        (the app away) cut short.
    - **The close is just its X**, in each field's ink (`HeaderIconButton`'s
      `bare`), its tap area the button's. The faint discs went with it.

  - **A line to a screen** (round 8, 2026-12-07). A day told as a paragraph
    typing out was something to read, not watch. Now:
    - **The story step reteaches, a statement to a line** (`STORY_VERSION`
      `sundaybest-story-3`): two to five lines a day, the first saying what
      it was about ("This day was about forgiveness."), each one plain,
      whole sentence restating a point the day taught, so a day's lines sum
      it up; one to three for the big idea and the close. Casual comes from
      everyday words, never from style. Code turns down fragments, ellipses,
      two sentences to a line, a line that doesn't end as a sentence, and
      lines over 79 characters. Every day opening the same way is now the
      point, so that check went. (A dramatised try, scene-setting in
      fragments, was rejected outright: the lines teach, they don't tell a
      scene.)
    - **No contract change.** The lines are joined with "\n" into the
      fields the story already has (`days[].line`, `bigIdea`, `closing`), so
      the database, the contract and its bounds are untouched. Stories
      written before are parted at their sentences' ends (`storyLines`).
      `npm run stories:backfill --write` rewrites a plan's story in the new
      voice.
    - **The film** shows each line on its own screen (`parted`), under
      "DAY 2 · <the day's title>", the title from the plan, never the
      model. A day's lines share its colour: the next fades in over the
      last (`beatFadeMs`), no wash, its label held still and its words at a
      fixed place down the screen, so the label never moves. Colour washes
      only between days. One bar fills across a day's lines (`barSpans`),
      and taps step a line at a time.

  - **Said properly, and the mist** (round 9, 2026-12-07).
    - **Stories explain, never squeeze** (`STORY_VERSION`
      `sundaybest-story-4`). Round 8's one-sentence-a-line rule, with two
      to five lines a day, squeezed points until their meaning went ("God's
      word bears fruit in different measures without comparison."). Now:
      - screens stay short (79 characters), but an idea takes as many as it
        needs: three to twelve lines a day, one to five for the big idea,
        one to four for the close (the most only catch a runaway);
      - a line can lean on the one before when that's unmistakable, and a
        sentence can carry on to the next line at a natural pause; each
        part's last line finishes its sentence;
      - every line names what it's about ("making disciples", never "that"
        or "his assignment"), with enough context to follow without the
        day;
      - Scripture keeps its own words for the key phrase ("make disciples
        of all nations");
      - what a point means for the reader comes from the text, said by
        naming the thing again in plain words. Stock church phrases ("in
        your own strength", "lean into", "God's got this") are turned down
        in code with the summary words. The close is something true from
        the plan, no longer "reassurance".

      The story's bounds went up to match, on the server and in the app's
      contract together (a day 1000 characters, the big idea 450, the close
      360), or a longer story would fail the app's whole plan. The app
      wasn't released, so no older install reads the old bounds.

    - **A finished plan's mist comes alive.** A whole planet answers the tap
      by spinning; a broken-open one stays still and its mist answers
      instead. The very mist in the shell, from exactly where it is and in
      exactly its look, starts to act like smoke. Every part of it drifts and
      billows its own way, and like a lid lifted off smoke its edge lets go
      quickly, then slows as it spreads and thins. (A first, gentler pass
      was too subtle.) Progress's planet gets room round it for the
      loosened mist, so its edge is never cut off.
      It's the plan's still mist image read through a slow current that
      differs from place to place (`drawSmokingMist`), so at the tap it's
      the still mist exactly, then eases into moving (`mistSmoke`). It keeps
      drifting through the film, and settles back into the still mist as
      the film closes, the moving one fading over it so it never runs
      backwards. Only the mist moves; the pieces don't change.
      - Two tries that missed: a bright textured flood poured over the whole
        screen, then separate wisps circling the planet. Both made the mist
        something else instead of the mist itself moving.
      - It's drawn moving only while the planet can be seen. Behind the
        story it's the still image, so it costs nothing there.
      - Not under Reduce Motion; unfinished plans are unchanged.

- **Next:** reflection sentence starters, which replace the longest
  reflection in the words scene (`docs/what-you-covered-plan.md`).
