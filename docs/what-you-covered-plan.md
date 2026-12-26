# What you covered — the plan, told back as a short film

**Status:** stage 1, the film, built 2026-12-03 (ADR 0059): it plays on a
sample story in development builds, and on what every plan already has in
builds for readers. Stage 2, each plan's own story, built 2026-12-03:
written by the API once a plan is ready, read by the film, and
`npm run stories:backfill` for existing plans. Round 3, built 2026-12-04:
the story told in a warm voice of its own, one screen a day; a question at
the end with things to carry, picked and kept on the phone and listed on
the end card; and the colour changes run on the film's clock (ADR 0059).
Next: the reflection starters, planned screen by screen when the user says
go.

## What it is

"What you covered" sits under the plan on Progress (`ExploreFoot`). Today it
goes nowhere: `use-progress-view.ts` has `explore: () => undefined`. It
becomes a short film, about 30 seconds, that plays by itself, full screen. It
tells the reader their plan back as a story, so they feel good about what
they've done.

It's not a place to learn or look things up; Progress's own rows already cover
the numbers. It works for any plan:

- **So far:** the days done carry their lines, the days ahead show only their
  number, and nothing pushes the reader to keep going.
- **Finished:** it ends on the plan's closing line.

## The planet: bookends only

The planet stays restrained; the user felt anything more would read as a game.

- **At the start:** it's where the film comes from. Colour floods in around
  it, it fades, and the story takes over.
- **In the middle:** no planet. Only colour, typing and the story.
- **At the end:** it's back exactly as it is now, turning slowly as it does on
  Progress. A finished plan's is already open with its cross; the break isn't
  played again, since Plan complete already played it.

No carving it scene by scene, no spinning it, and nothing to tap on it.

## The story, written when the plan is made

This is a new, small generation step that runs after the plan's main content
exists. It reads the plan's About this plan (overview, key takeaways,
Scriptures) and each day's Read, so it sounds like the plan the reader has
been living in. It writes:

- **one line per day**: what that day added to the whole, not a summary of it
  ("You started with what you're carrying." … "You saw it was never yours to
  carry.");
- **the plan's one big idea**, in a sentence;
- **a closing line**, for a finished plan;
- **an anchor passage**: one key reference, its text taken from the Bible
  already on the phone.

Rules: it frames, never quotes the sermon ([no sermon quotes]), and it's
checked like the rest of generation ([faithful expositors]). Being a step of
its own means:

- if it fails, the plan still works and the film falls back to a simpler one;
- the same step can be run later for plans that already exist (a backfill).

## Reflections become sentence starters

Reflections are the least-used part of most Bible study apps. A blank text box
under a question is what people skip.

- Each day gets **one sentence starter**, written from that day's Read, so
  finishing it feels easy and worth it ("The thing I keep trying to carry on my
  own is…"), not the same line every day. Generation changes to write these in
  place of today's questions.
- The Reflect step's screen changes to match. That's design work of its own,
  planned screen by screen alongside the film.
- What's written stays on the phone, as now.
- Existing plans keep their old questions and answers, unless starters are
  written for them in the backfill.

## The film, scene by scene

Every scene's words type in with the app's typing effect, the one Home's
welcome note uses. Scenes change by a wash of colour, never a cut. A soft
haptic marks the main beats.

1. **SundayBest Red `#D62626`**, white words. The planet as it is, where the
   film begins. Colour floods in around it and it fades. The plan's name.
2. **The days**, on **lighter Red `#E24A4A`** (new). Each day's line types in
   in turn; days still ahead show only their number.
3. **The big idea**, on **Vesper Blue `#1B2A4A`** (new), in cream `#F4F1EB`.
4. **The anchor passage**, its reference and text, in the serif.
5. **Their own words**, only if they finished a starter: **Folio Cream
   `#F4F1EB`**, ink `#111113`, slow and large, a short red line, "Day 4". No
   haptics; the quiet scene.
6. **The closing line** for a finished plan, back on Red. For one part-way
   through, a line that fits where they are, without pressure.
7. **End card, on White `#FFFFFF`**: the planet as it is, the plan's title,
   and one small line of numbers (days · books · Quick Check). Done and Share.

(Deep Green `#1A7044` stays available if a Quick Check moment is wanted.)

Controls:

- thin bars along the top show how far it is;
- touch and hold pauses it;
- swiping down closes it, back into the planet on Progress;
- Reduce Motion shows each scene's words still, with no wash.

## Not doing

- verse counts (a day's verses can't be known), and tapping a verse;
- response cards ("Where does this land?");
- an interactive planet;
- streaks, or anything assuming when the reader studies
  ([never guess user timing]).

## To decide when it starts

- the colours as above, added to the theme first;
- the animation throughout (nothing animates unless directed: this needs the
  user's yes);
- the backfill for existing plans: their story lines and starters written in
  the background, or the simpler film for them;
- the Reflect step's new screen;
- the API contract for the story fields, which touches `src/core/api/**`
  (plan mode).

Round 8 (2026-12-07): the story is told a statement to a screen, each day's lines reteaching it under "DAY n · title" (ADR 0059).

Round 9 (2026-12-07): stories take as many short screens as an idea needs, subjects named, Scripture in its own words, no church filler; a finished plan's own mist comes alive at the tap, drifting like smoke from where it is (ADR 0059).
