# home

The Home tab, set as an editorial page on white: the masthead, then the study
under way (`FeaturedStudy`), set as a front page's feature, open in the
page's column — in line with the date and every section under it:

- **Its head:** a heavy rule over a fine one in ink (`DoubleRule`: 2pt, then
  0.6pt 3pt under it, the welcome button's own inner rule), straight under
  the masthead — about 24pt under the wordmark — so the two read as one head;
  under it "IN PROGRESS" in the accent and "DAY 2 OF 7" in ink.
- **No frame:** no rules down its sides; it stands open on the page. Under
  Continue, the page's plain rule between sections (as between the game and
  the verse), a section's gap above and below it.
- **Inside:** its 16:9 artwork (opening the plan, which it zooms into), the
  title in Canela, today's study and minutes in Söhne, and Continue, black
  (grey while the next day waits).

Or, with none under way, the way to start one. Under it, today's game, then
the verse of the day, open on the page.

**Today's game** (`DailyGame`) is RISE's game card (`RiseCard`), set as a
game's store screenshot (`RiseKeyArt`): a run under way, from the game
itself (`riseKeyArt`: a missed pair's black mess, a saved one in the sky, the
third pair under the line, the wrong answer scribbled over), the question in
the sky, and the rules stuck on as stacked stickers (`RiseCallouts`, placed
by `riseCallouts`): "LET THE CORRECT ONE RISE" over the correct answer,
"DRAW ANY MARK ON THE WRONG ONE" under the wrong one. The first time it's in view
each session (`useKeyArtReveal`, on Home's scroll), the fingertip paints the
scribble on (`logic/key-art-reveal.ts`) and the stickers slap on; then it's
still. The card is flat (`Card` `feature`: no edge, no shadow; its words in
line with the page's), its art's corners the plan artwork's (16pt), so
Home's two pictures match. Its board has extra sky
over its line, for room at the top (`riseKeyArt`/`riseStage` `skyRoom`): the
question drops a third of the way into it (`riseCallouts`' `question.top`)
and the saved rest under it (the stage's `ceiling`), so the top is open sky.
One `RiseSky` behind the bare board; the painted board over it draws none. Under the
art (its section labelled "DAILY TRIVIA GAME" in red over it, today's
number opposite), "RISE" large with a red "30 SEC" sticker; "Six questions.
Thirty seconds. New every day."; and one button (`riseCardAction`) — "How to
play" until the practice round's done (`useSeenMoment("rise-practice")`, or
any real day already played), then "Play today's six", then "See your result"
with today's board as it was left. Once learned, "How to play" stays a quiet
link. "How to play" opens the game straight into its practice round. The whole card does what its button does. The live preview
(`DailyRise`) is kept behind the developer menu's "Home: Switch game card /
live preview" (`useGameMode`).

As Home scrolls (`useStudyScroll`, `logic/study-scroll.ts`): the artwork is
held back a little (parallax); pulled down past the top, nothing grows or
fades. The words, and its head (the double rule and labels) with them
(`getHeadOpacity`), fade as they reach the top; and a white plan bar (`StudyBar`) comes
in under the status bar as the artwork leaves, the artwork flying up into its
thumbnail (`ArtworkFlight`). The masthead fades as the double rule rises,
gone the moment the rule touches the wordmark's paint (`getMastheadOpacity`), and the bar's words and button come
in only once the double rule reaches the top of the screen
(`getBarWordsOpacity`), whole as the artwork lands. The bar's foot
is a straight 1pt hairline, as an iOS bar's, so it reads apart from the page
scrolling under it. Let
go halfway and it glides to one end. Under Reduce Motion there's no parallax
or flight; the bar simply fades in. The previous hero is in
`legacy-home-hero/`.

## Before there's a plan

**No plans of their own yet** (`onboarding`): Home is one thing to do
(`HomeOnboarding`). The day's verse sits quiet at the top (the Scripture
face's italic and its reference — no card, no actions); at the foot, under the
thumb, "Turn a sermon into daily study.", how ("Search for it by name, or paste
its link."), a field that's a button (`SermonFieldButton`, the app's search
pill) opening New Plan with its keyboard up, and "Try a sample instead" as a
quiet link when there's a sample. No hero, no verse card. The tab bar leaves
out its plus meanwhile (`useHideTabBarFab`), and the tabs take its room —
the plus arrives with the first plan. It never guesses when the sermon was
heard.

**Plans, but none under way** (for now): `StartHereHero` takes the plan hero's
place in its own frame — full width, rounded at the top, the same room to
breathe — on the brand's red (`accent`), flat, in white: "START HERE", "Turn a
sermon into daily study", Add a sermon (with a plus, `actionIcon`), and
"Search for it, or paste its link."

## Previewing Home's states

In development builds (`homePreviews`), nothing is drawn on Home for it: shake
the phone and React Native's developer menu lists Home's states with made-up
plans (`logic/home-preview.ts`, `hooks/use-home-dev-menu.ts`) — "Home: Real
data", loading, couldn't load, no plans yet, none under way, a day open, today
done, two under way — and "Home: Replay the welcome". "Start over as a new
reader", in the same menu, makes the phone a stranger to SundayBest (ADR 0035).

## The verse of the day

Under the plan card — or "Start here", before there's a plan — set on the page
itself, with no card or edge round it and room above it (`VerseCard`):
"VERSE OF THE DAY" in the red tracked mono, the verse centred in the Scripture
face, its reference in red with the reader's translation ("Colossians 3:13 ·
BSB") and the day it's for beneath. Then, centred, a heart and Share
(`VerseActions`, `RoundIconButton`), and last SundayBest's line for the day as
an epigraph: a short red rule over it in the Scripture italic (`VerseCaption`).
A long passage shows its key verse, whole (`pickKeyVerse`,
`@/entities/scripture`).

No paint on it: on Home the wordmark's stroke is the page's one, so it stays
the brand's mark.

- **Sharing**: the verse itself is a button, as is Share; either opens iOS's
  share sheet (`@/core/sharing`) with a picture of the verse and its words.
- **The picture** is `VerseShareCard`: the verse, its reference and day at 4:5
  on the paper, signed with the painted wordmark, drawn well off the screen and
  hidden from VoiceOver; only its snapshot is seen.
- **The words** are the whole passage, quoted, then "Colossians 3:13 (BSB)".
- **The translation** is the reader's when the app carries its words (BSB,
  KJV); any other shows the BSB.
- **Liking** is kept on this phone only (`liked_verses`, `useLikedVerse` in
  `@/core/storage`), shown at once and put back if the phone can't keep it.
  A like gives a selection haptic.

**Its data** is `data/daily-verses.json`, built by `npm run build:verses` from
the list in `scripts/daily-verses/daily-verses.json` (a date, a caption, a
reference for each day) and the Bibles in `api/data/bible`. It's in the app, so
the card is there at once, with no network. A test fails until it's rebuilt
after the list changes. Past the list's last day it starts again from the top
(`pickDailyVerse`). A day with two references shows its first; the build lists
those.
