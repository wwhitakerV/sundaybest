---
paths:
  - "src/ui/**"
  - "src/features/*/components/**"
  - "src/features/*/screens/**"
  - "src/theme/**"
---

# UI rules

## Structure

- One component per file, named after the file (`PascalCase.tsx`). Its test
  mirrors the path under `tests/` (`tests/ui/organisms/Screen.test.tsx`).
- `src/ui` is sorted atomically: `typography/`, `atoms/`, `molecules/`,
  `organisms/` (see `src/ui/README.md` for what goes where). A part with private
  hooks keeps its own folder inside one (`organisms/tab-bar/`); a small system
  that isn't one component sits beside them (`burst/`, `header-entrance/`).
- 250 lines a file at most (lint: `max-lines`). A long render becomes named components, not
  one long block of unnamed JSX.
- `src/ui/` is generic: if it could not appear unchanged in a different app, it
  belongs in the feature slice. It never knows an app route: a control that
  navigates takes what it does as a prop (the tab bar's `fab`).
- A `ui` component never imports `features`, `core`, or `app`. Data and callbacks
  arrive as props.

## Every component

- Accepts and forwards **`testID`**. Every interactive element has one, and so
  does anything a test needs to find. Put it on the outermost element the caller
  would target.
- Reads colour from `useTheme()`. **No hardcoded colour** — both a light and a
  dark value must exist for every token. Lint rejects hex, `rgb()`/`rgba()` and
  `hsl()`/`hsla()` literals outside `src/theme` and the mock data.
- Takes spacing, corners, and control heights from `space`, `radius`, and
  `controlHeight` (`import { space } from "@/theme"`), and a card's shell from
  `Card`. A number off the scales is a named constant with its reason (ADR
  0016).
- Draws text only with `src/ui/typography` components (a `variant` and a
  `tone`; `style` for layout only), and takes input with `TextField`. No
  react-native `Text`/`TextInput`, no `theme.typography` reads (ADR 0015).
- Has an accessibility label where the visual is the only cue, and a hit target
  of at least 44x44 points for anything tappable.
- Handles the empty, loading, and error states, or takes them as props. A screen
  with only a happy path is unfinished.

## Scrolling pages

Every page that scrolls composes `ScrollScreen` (`src/ui/organisms`), `ListScreen`
for a long list, or `MilestoneScreen` — all three are `ScrollFrame`, and nothing
else draws a page's top or foot. The scroller runs the phone's full height and
width; the page inset sits on its content and on the header, never around the
scroller (`<Screen padded>` around a `ScrollView` is wrong).

- **The top** is the `header` slot: it floats over the scroll on its own
  backdrop (`HeaderBackdrop`, drawn inside the header's block, so it's never
  see-through, measured or not) —
  solid behind the status bar and the header (at `edgeFade.peak`, 0.85, so what
  scrolls under still shows faintly — every page-edge fade and tint shares it),
  fading out 16pt below it — so what
  scrolls up dissolves under it. With no header the status bar still gets it.
  A header with controls that sit low in it (Study's steps)
  takes `headerFade="gradual"`: a thicker, eased fade inside the header's own
  block, ending exactly at its bottom edge.
- **The foot** is the dock (`FloatingDock`): the tab bar's own container — same
  place, height, side margins, and fade (`BarFade`, its curve `getBarFade`: nearly
  solid below the pill, thinning quickly behind it, gone 16pt above it). It's
  the one fade behind every bar at the foot — the tab bar, the dock, New Plan's
  search — and a page under the tab bar draws none of its own (`useUnderTabBar`):
  two would stack and look different from the next page. As the tab bar rises
  back into place its fade stays where it rests and only fades in
  (`useTabBarRevealParts`' `steady`): a fade sliding up over the page looks loose. Pass `footer` one `Button`, or a bar's pill (Study's pager);
  a verdict goes in `feedback` (`FeedbackPanel`) and takes the dock's place.
- Content rests clear of both (`useFrameClearance`, from `getFrameEdges`); never
  hand-tune room for a header, footer, or fade, and never hand-roll a fade.
- Home draws its own hero and is the only exception. Plan Detail is a
  `ScrollScreen` like any other page (ADRs 0050, 0051).
- **A long list is `ListScreen`, on FlashList:** only the rows near view are
  drawn, and they're reused as it scrolls, however long the list grows. So a
  row never keeps state of its own — what it must remember resets when it's
  reused (`useRecyclingState`, from `@shopify/flash-list`); its artwork is
  keyed to its image (`recyclingKey`, as `VideoThumbnail` does), so a reused
  row never shows the last one's; rows of more than one kind say which
  (`itemType`: Weeks' months and weeks). Space rows with `gap`, never a gap in
  `contentStyle`. A list whose rows animate in, out and into new places
  (Plans' search results) is Reanimated's `Animated.FlatList` instead —
  reuse would break those animations.
- **Plans is a library, read down one column** (`PlansScreen`, ADR 0039),
  as an independent magazine's contents are: quiet, spacious, every plan a
  publication worth keeping, and no dashboard chrome. `ListScreen` with a
  pinned header ("Plans" at the left; the search at the right, from two
  plans) whose foot rounds into the list (`RoundedEdge`,
  `FEATURE_ARTWORK_RADIUS`). Under it the shelves as `FilterPills` — My
  studies, and Done only once a plan's finished. My studies leads with the
  unfinished plan opened last on this phone (`plans_opened`, falling back to
  the plan's own last change), featured as an issue (`PlanIssue`, in
  `@/entities/plan` — Home's `PlanFeature` is to follow it), set to read at a
  glance and to fit an SE with Continue in view: the artwork; its church
  and Scripture in tracked capitals (`GRACE CHURCH · ACTS 1:4–8` — no issue
  number, which reads as a day); its title (`SerifTitle` `issue`, two
  lines); a line in Tiempos italic, two lines at most, run in after its
  label and a colon in tracked capitals — so it explains itself. The step
  waiting, its label in the accent as the day it's on is (`READ:` its first
  sentence, `SCRIPTURE:` its first verse quoted, `REFLECT:` the question,
  `PRAY:` the prayer's first sentence, `QUICK CHECK:` how many questions,
  never the questions), built as a step's name and words; with nothing
  waiting, `FROM THE SERMON:` in grey and its words, quoted. Never the
  sermon's colours, and never a box (an outline means it can be pressed). Then, under a hairline (`divider`), its foot:
  its days led by "DAY" (`DayMarks` `labelled`) — done in ink, the day it's
  on in the accent, the rest `textMuted` — opposite a black `CompactButton`
  that hugs its words (at least 110 wide): `Continue` or `Start` with
  lucide's long `MoveRight` set as one of its words (`typeset`, at the
  type's own stroke), or `Tomorrow`, `waiting`, with no arrow. The day's
  number is in its days, never the button. Nothing behind it — no wash,
  panel or border: it leads by its place and its type.
  It is two sections that look as one: its content (the artwork and its
  words, `frameContent`), which opens the plan from a tap anywhere on it and
  is one VoiceOver button; and its foot, whose Continue opens the day's step.
  Home's `PlanFeature` is split the same way.
  Whenever that Continue is out of view (below the fold on an SE, or under
  the header) the tab bar takes it. Under the lead, a department head (a
  hairline, "More studies" in the serif, its count opposite), then every
  other unfinished plan, most lately active first; Done, the finished ones,
  most lately finished first. Each is one full-width entry, never a grid
  (two columns are too small at 375pt): the 16:9 artwork, the folio, the
  title (`SFProTitle` `offer`, two lines), and, unfinished, its days led by
  "DAY" — done in ink, the rest faint, never the accent, which is the
  lead's alone — no card, outline or badge. Every folio is the lead's
  (`MonoLabel` `labelTracked`): its church and Scripture, and finished,
  `FINISHED OCT 19`. Never an issue number (beside the days it reads as a
  day), and never a preached or upload date: the app can't know when a
  sermon was preached. A plan's length is its days. The list ends in a colophon of plain facts (`12 PLANS · 58 DAYS
STUDIED · SINCE MARCH 2026`), never a goal or a streak.
- **Plan Detail is the plan's days, one at a time** (`PlanOverviewScreen`,
  ADR 0051), as simple as it can be: nothing on it is decoration. Opened
  with a plain push, never a zoom. A `ScrollScreen` `fixed` under the app's
  header: Back, the day centred, and at the right the sermon's artwork
  (`SermonHeaderThumb`: 44pt tall framed, a little under a header button so it sits in the header, 16:9, in a thin light ring that says it can be tapped — `FramedThumbnail` `tappable`, 1pt, 4pt inside; no badge),
  which opens About this plan (`PlanAboutSheet`) — the plan's home, only its
  grabber at the top: the sermon's art across its width (where the sermon will
  play), its title and channel beneath, and a black "Share this plan" (sharing
  is to come); then the accent rule and "About this
  plan" in the serif, the overview in ink, Scriptures referenced as one line
  in tracked capitals, and key takeaways; and apart at the end, "Reset plan"
  as plain text, asked first. Fixed at its foot, under a hairline running the
  sheet's width, the plan's pages as round buttons sharing the full width
  (`PlanActions`): the daily
  reminder saying when it is ("Daily · 7:00 AM", or "Reminder off") and how
  plans are made — a page opened from it starts its push and the sheet closes a
  frame on. The header's title is the day and its state, short enough to always fit
  ("Day 1 · Today", Today in the accent; "Day 1 · Done"; "Day 2 · Locked"),
  in ink, not the chrome's grey (`ScreenHeader`'s `titleTone="text"`, and
  `titleAccent`). The page starts with the day shown
  (`DayShown`): its title, the page's H1 (`DisplayTitle` `page`: the hero's
  size, set looser, -0.5); under it, what the title means in one short line,
  written with it (`SFProBody`, supporting grey; a plan made before days had
  one shows none); then how long it takes in tracked capitals ("11 MIN", and
  "· FINISHED NOV 3" once done) — never its stage or passage counts, which
  hardly change and are on the order below, and no step bars. No Continue
  button (v2): the stages are the way on. The day's title runs the full width.
  32pt under the day, the stages (`DayStepList`, v2; v1 is in
  `legacy-plan-detail-v1/`): no cards or borders; a track down their left
  (`StageTrack`): each stage's Roman numeral in ink, semibold (`MonoLabel`
  `numeral`: the semibold label cut, untracked so it centres), the most
  prominent thing on the track, in a 28pt light ring (`sequenceLine`),
  filled `success` green with a white tick in the numeral's place once
  done, joined by a 1pt line in the rings' grey that stops at each circle's
  edge. Each circle is level with the middle of its stage's label row
  (`useLabelMark`). Each stage is named in tracked capitals ("PRAY", its
  numeral in its circle), its dot leader (`DotLeader`) running across to
  end level with the tip of its chevron, which sits at the end of its main
  line, centred on it however many lines it takes: a muted chevron (firm
  stroke, `StageChevron`) on every stage. On the stage you're on, "START"
  in white tracked semibold capitals on the wordmark's own paint in
  SundayBest red sits on the label row where its dots end, clipped to its
  band, its foot cropped (the measured width of "START" and 36pt for the
  brush's tail), the stroke mirrored so its dry start bleeds in from the
  screen's right edge, 17pt off (`PaintedWords`, `PaintStroke`,
  `assets/paint-band.svg`); its chevron stays on its main line with the
  others, so the chevrons make one column down the right. Under the label, 12pt below,
  one short, complete line naming what's inside — the reading's title, the
  passage, "Two questions to sit with", the prayer's title, the Quick
  Check's count — in one Canela size, the row's largest type (22, 20 or
  18pt by fit), so it carries the stage and the light label row reads as
  its heading. 8pt above and below each stage's words. Every label row
  keeps the paint's height, so nothing shifts as the stage you're on moves
  (the stages' scroll view runs to the screen's edges so the paint isn't
  clipped). Every stage opens in any order; the paint is always on the
  first one not done (`findNextStep`), passing over Reflect once Pray's done
  (it's optional), and a Quick Check is painted once Devotion, Scripture and
  Pray are. A Quick Check waiting on the study is a row like the rest and
  opens to its launch, locked; a lock on a day not open yet. The page fits every iPhone without
  scrolling: it measures the room (`useStageFit`) and takes the roomiest of
  three fits (roomy, regular, compact — never a line under 17pt; compact
  drops the art and sets the title a size down), sharing what's spare; each
  stage is measured at the fit it's drawn at, so a line that wraps (two
  lines at most) is counted and the last stage is never pushed off; only
  at larger text sizes do the stages scroll, starting at the current one. The tab bar steps away: in the dock,
  the plan's days drawn as the tab bar is (`DayBar` in
  `organisms/tab-bar`: its `TabCapsule`, its `TabRow` and grey pill, its
  rise into place, `useTabBarReveal`), always seven
  slots: the day shown reads "Day 3" on the tab bar's grey pill, as wide as
  its words need, sliding and widening to each pick; the other days sit
  close, numbers only, never under 44 wide (`getActiveSlotWidths`); every day's
  number in ink, semibold (`SFProLabel` `dayBar`), today's white on a red
  disc, which grows into a 3pt red ring the pill's own size when today's the
  day shown, the grey pill fading out as it grows, on the pill's own spring, its number becoming "Day 3" in red
  (`TodayMark`), and a faint
  dot in the slots past the plan. The sermon lives in About this plan
  (`PlanAboutSheet`, a sheet with only its grabber): its artwork at the left
  and its title and channel beside it (`SermonRow`; the channel is whatever
  YouTube names, never "pastor"), then the accent rule and "About this
  plan", the overview, the Scriptures referenced as one line in tracked
  capitals (not chips: they aren't pressed), and the key takeaways as cards
  on the soft fill with no edge, swiped, running to the sheet's edges. No
  Completed or Coming up lists for now.
- **The Daily Study's header has no title** (`StudyHeader`): Close, the
  step tracker, and text size. The tracker says where you are and what's
  left; "Day 1 of 7" or the stage's name would only repeat it. A step's
  eyebrow (`StudyKicker`) appears only when it counts something the tracker
  doesn't ("Question 1 of 2", "Scripture 1 of 2"); never just "Day 1 · Read".
  Read opens with the day's title and its summary under it, as Plan Detail
  shows them, then the reading with no "Devotion" heading; "Scripture study"
  still marks its turn.
- **The Quick Check's launch** (`QuickCheckLaunch`, from `describeQuickCheckLaunch`):
  one screen on every iPhone, no tracker, no status line. Opened from Plan
  Detail before the study's done, Start is disabled and says what's left
  ("Finish Pray to unlock"; "Finish today's study to unlock" with more than
  one step left). At the top, "QUICK CHECK" on the
  SundayBest paint bleeding 17pt off the left edge (`PaintedWords`), 42pt
  over the title (the title keeps its place from when a status line sat
  above); its
  questions and minutes, in words, as the title ("Ten questions. / Three
  minutes."); how many come from the sermon and from Scripture as two large
  numerals over tracked labels (a source none comes from left out); then
  its facts as a spec sheet (`LaunchFacts`): a hairline over each row, the
  label in tracked grey capitals on its own line, the value in ink under it
  at the full width (two lines at most), so the narrowest iPhone fits — PROGRESS ("4 of 10 answered", part-way only), PASSAGES (by
  chapter, "Genesis 16 · Psalm 139"), FORMAT (in words alone, "Multiple choice · finish-the-verse": the large numbers are the page's one count), ANSWERS ("Right & wrong. Explanations for both."). Two blocks, 32pt
  apart: what it is (status, paint, title), then what it covers (numbers,
  rows).
  Never a question's wording. Counts and passages come from the standing's
  `breakdown`; without one they're left out. **It always shows first**: an
  attempt under way opens here too ("Continue Quick Check", its PROGRESS
  row first), and so does one just taken again ("Start
  Quick Check"); only a finished one opens on its results.
- **A step completes as it's landed on** (ADR 0053): Devotion and Pray
  when their page shows, Scripture once every passage's page has this visit
  (`useStepLanding`, `completedOnLanding`). Next only turns the page. Reflect
  completes when every question has a non-blank answer (`isReflectAnswered`),
  and it's optional. Steps record in any order; the Quick Check unlocks and a
  day finishes with Devotion, Scripture and Pray (`isStudyDone`). Finish with
  one still unopened says which ("Open Devotion and Scripture to finish the
  day.").
- **The study's reading sheet** (`ReadingSheet`): the text size on a ruled
  scale (`StepScale` — − and +, the dot dragged step by step, or the line
  tapped), and four papers (`PaperPicker`): Cloud, Cream, Strato, Night, each
  a 3:4 swatch with "Aa" in its own ink and its name under it, one sliding
  ring on the picked. Each paper is a whole designed theme
  (`src/theme/reading-papers.ts`); only SundayBest red is the same on all.

## Home's game card

Today's game on Home is RISE's game card (`RiseCard`), set as a game's App
Store screenshot, drawn from the game itself (`riseKeyArt`), never an
illustration and never the game running: **a run under way** — a missed
pair's black paint on the board and torn latex on the line, a saved one
green in the sky — and its third pair half a second from the line, the
question in the sky, the wrong answer scribbled over, a fingertip at the
stroke's end, **the rules stuck on it** as tilted, stacked `Sticker`s, each
arrow pointing out of its balloon: "LET THE CORRECT ONE RISE" over the
correct answer, "DRAW ANY MARK ON THE WRONG ONE" under the wrong one. Say
"correct", never "right", which reads as a direction. The picture must
explain the game before a word under it is read; loud and a little rough
beats polished. The first time it comes into view in a session it plays
once (`useKeyArtReveal`, `motion.keyArtReveal`): the fingertip paints the
scribble on (the painted board revealed over its bare twin), then the
stickers slap on one by one; then it's still. Never under Reduce Motion,
and never on a loop. The card is flat on the page — no edge, no shadow — its art's corners the
plan artwork's (`FEATURE_ARTWORK_RADIUS`, 16) so Home's two pictures match,
its words in line with the page's (`Card` `feature`, `edge={false}`) — its
board drawn with extra sky over its line, so its top breathes (the board's
own sky, never a band laid over it). Over the card, the section's label,
"DAILY TRIVIA GAME" in red, today's number opposite; under the art, "RISE" large (`DisplayTitle` `page`) with a
red "30 SEC" sticker, one line, and **one button** — "How to play" until
the practice round's done, then "Play today's six", then "See your result"
(soft, today's board in the art, no callouts). Once learned, "How to play"
stays a quiet link under the button. The whole card does what its button
does, and it fits an SE whole with its label row. The live preview
(`DailyRise`) was archived with the development menu (`legacy-dev-menu/`).

## RISE's first time

RISE is taught by playing it, in the game's own words everywhere: **let the
right answer rise; draw any mark on the wrong one.** Never "paint over" —
any mark counts, and the words say so. There are no static pages:
Home's card shows the rules as annotated art, and "How to play" goes
straight into the coached practice round (as does every visit until RISE is
learned — the practice done, or a real day played). RISE's sky runs full
bleed to the top of the screen, behind the header: one `RiseSky`, the only
thing that paints it — boards draw none, so nothing can fall out of step —
a shade darker for each balloon saved.

The practice is coached the way good mobile games teach: **freeze, point,
wait for the move, play on.** The board stops where the pair is whole and
readable, the question above it — never while it's still coming up from
the foot. It stays in full colour: no dim, no spotlight, no card. The words
are large in the sky; the move is shown in the Home card's language — a
sticker pointing at the wrong answer, and a ghost finger drawing a quick,
loose mark on it in the game's real paint and brush — never covering it. It moves on only when the player has really done it,
and tells them why when they haven't (a tap, the wrong pick). It's required
once; anyone who's played a real day counts as having had it.

## Navigation behaves as iOS's does

Three rules, the ones Apple's own apps keep:

- **Back returns to the page the reader was just on.** It never changes tab,
  and no Back is "deterministic" (a fixed destination in place of
  `router.back()`).
- **A tab tapped again goes to its first page,** always (the tab bar's
  `stackRootReset` puts it back even if a link left the stack without it).
- **What's opened appears where the reader is.** A plan opened from Home,
  Progress or the generation bar opens in that tab; one found in Plans'
  search opens on top of the results, and one from Weeks on top of Weeks, so
  Back returns there; a setting opened from a plan opens over the plan.
  Leaving a study, Day complete's Done and Plan complete's close included,
  slides it away to where it was started. Never send someone to another tab's
  stack. A finished plan opens at Plan complete over its overview, so its
  close leaves the reader on the overview, already there and settled
  (`useOpenPlan`, `planCompleteHref(planId, reopenedFrom)`): Plan complete
  slides up alone in the study, which is always over full screen
  (`OVER_FULL_SCREEN_OPTIONS`) — never a plain full-screen modal, under which
  iOS takes the page out of the window and react-native-screens holds back
  every change to its stack until the modal closes. Never pick a modal's kind
  from its route's params: the top stack's route carries only its path's
  `planId` when it's presented, so the guess comes out wrong. Once it's up (`transitionEnd`, on its
  own page or the study's), it lays the overview in the stack it was opened
  from (`useLayOverviewUnder`): a reset of that stack, never a push, which
  would bring the stack forward and close the study; unanimated, from its
  `finish` param (dropped once it's shown, `useDropFinishWhenShown`). While
  laid, the overview settles unseen — the tab bar asked away
  (`useHideTabBar`'s `evenUnseen`), its day bar up — and as Plan complete
  closes its header buttons are simply there (`HeaderArrivalProvider`'s
  `arrivesSettled`). A
  `Stack.Screen`'s `name` is the route's file path in its folder
  (`OVERVIEW_SCREEN_IN`): a page that's a folder's `index.tsx` is
  `[planId]/index`, never `[planId]` — a wrong name is silently ignored.
  Never push an animated page under a full-screen modal in the same tap: it
  slides in after the modal closes. Build
  the link with `@/entities/tabs` (`placePlanHref`, `OVERVIEW_SCREEN_IN`,
  `placePageHref`, `placePrivacyTopicHref`) and where the reader is from
  `useFocusedPlace(PLACE_ROUTES)` (`toPlace`) — see `src/app/README.md` for
  the routes this needs.
- **One tap, one movement.** Never close one page and open another in the
  same tap (`router.back()` then `push`): iOS can only do them one after the
  other, so the reader sees where they were before where they're going. Open
  the page on top of where the reader is, or have it already underneath what
  closes. New Plan opened from Plan complete or the generation sheet rises
  over it, and takes it with it when it leaves (`useModalSession`'s
  `alsoLeaving`); the generation sheet's Open starts the plan's push, then
  closes the sheet a frame on.
- **A Bible translation pill opens Bible translation where the reader is:**
  inside the Study's own stack during a study (`STUDY_TRANSLATION_HREF`),
  otherwise in the tab they're in — Back returns to the passage. Every
  `PassageHeading` that's read in the app takes `onChangeTranslation`; only
  Welcome's tour leaves it a label.
- **A page's title says how it opened.** Pushed in a stack (The Word, Your
  words, the Quick Check page, Settings' pages): `ScreenHeader` — Back, and the
  title small beside it. Zoomed or slid up over everything (Weeks): a large
  title and Close (`ListSearchHeader`), its
  search beside the close once the list has earned one.
- **The tab bar stays under a half sheet,** as iOS's does — it's there the
  moment the sheet slides away. It steps away only for a full-screen page or
  modal. A new half sheet over the tabs goes in `AppTabBar`'s `staysUnder`.

## Fields

Every one-line field is the same pill (`FieldFrame`): at least
`controlHeight.field` (52) tall, so large text grows it rather than clipping
it; a 1pt `containerBorder` edge; a 20pt leading icon and the placeholder both
in `textSupporting`. On the page it takes the soft fill (`surface`); floating
over the keyboard it's white on a soft shadow (`raised`). A search is
`SearchField` (a button at its end while it's empty, as New Plan's Paste, sits
inside, drawn smaller but tapped at 44), any other line `InputField`. A value that can't be used
turns its edge amber (`incorrect`), never red. Never hand-build a field.

**Every keyboard can be put away.** A field carries a small Done on top of
its keyboard, at its right (`KeyboardDone`), so the way on it covers in the
dock comes back. Each field draws its own beside it (`SearchField`,
`InputField` and `TextBox`'s `done`, on by default, its id from `useId`): one
bar for the whole app can't follow fields that arrive later, nor reach into a
sheet. Off only where the field's own bar on the keys already closes it (a
search on `KeyboardBar`, the note sheet's Done).

Every box you write in, several lines tall — the Study's answer, Your words'
update, Settings' messages — is `TextBox`: the same soft fill and card edge,
24pt corners, 16pt inside, its words from the top, the placeholder in
`textSupporting`. Its place sets only its least height.

## Search

**Search earns its place.** A list offers search only once it's long enough
that scrolling stops being the quick way to find something — so the app grows
into the reader's needs, and a short list has no clutter:

| List               | Search                                     | From            |
| ------------------ | ------------------------------------------ | --------------- |
| Plans              | full screen, the server's (`/plan-search`) | 2 plans         |
| Your words         | in place, on the keyboard                  | 2 reflections   |
| Weeks              | in place, on the keyboard                  | 8 weeks         |
| Quick Check        | in place, on the keyboard                  | 10 Quick Checks |
| New Plan's sermons | always — it's how a sermon is found        | —               |

Once a list has offered search, it always does, though the list shrinks
again (`useEarnedSearch`, recorded on the phone; the rule is
`isSearchEarned`). Plans is the exception: its search shows whenever there are two plans or
more, and goes with only one left — there's nothing to find. A new list with a search names its threshold beside its
logic (`REFLECTIONS_SEARCH_AT`) and takes this rule.

**New Plan is a gallery with its search at the foot** (ADR 0061): "Find a
sermon", then the landing (`NewPlanLanding`), each section only when it has
something, under a group title: Recent (the last five, on the phone only,
with Clear), Trending (others' searches, as iOS suggests them:
`SuggestionRow`), then the gallery: For you, Popular and New as shelves of
thumbnails swiped across (`SermonShelf`), and every other sermon two across in
More sermons (`SermonGrid`) — thumbnails alone (`SermonThumbnailCard`), each
sermon once on the screen, a skeleton in their shape while they come. Plus
slides up at once: the gallery opens as its exact shape (`GalleryShape`, the
shelves' titles and breathing cards at their size) and hands over to its
thumbnails once the page is up (`usePageUp`) — only the cards in view at first
(each shelf's first two, More's first rows); the rest of each shelf once those
have filled in (`useAfter`), and More sermons a small batch at a time with room
between (`useGrowingCount`), so nothing competes with the motion. Never a
delay before the page moves. The
thumbnails then fill their grey slots one after another, left to right along
each shelf and down the grid's first rows (`revealOrder`, `thumbnailReveal`:
fading in as they settle from a little smaller, `motion.thumbnailReveal`).
A thumbnail tapped grows into its sermon's page's artwork, and on Back shrinks
home into its slot (`useThumbnailZoom`, a copy in `ArtworkFlight` flying
between the two while both hide, `motion.thumbnailZoom`); a search result's
does the same. A pasted link, a thumbnail off the screen and Reduce Motion
keep the page's plain fade. **One tap opens a sermon's page** (`SermonPage`) — no
selecting, outline, panel or Continue; nothing is made before "Create my
plan". That page is set as the plan it's about to become, as Plans' lead is
(`SermonPreview`): artwork, church and length in tracked capitals, the title
whole in the serif, straight on the page; then each choice under a rule
(`PlanChoice`): LENGTH, plain numbers with one black ring that slides, and
QUICK CHECK with its switch. What a search finds is a library entry, never a
card: small artwork, the same capitals line, the title with the words searched
in ink, a rule between. The gallery stays mounted behind it, so Back finds everything where it
was. The field, "Search or paste a YouTube link", rests in `KeyboardDock`
(`FindSermonBar`): the tab bar's twin at rest, the searches' slimmer bar on
the keys, always in view, never opening the keyboard by itself; with
the keyboard up, an X beside it puts it away and keeps the words, as dragging
the page does. Paste, a soft grey pill shown only while something's copied
(`useClipboardHasSomething`, which asks iOS without reading it), takes links only (with none copied it says so, and
how to copy one), sits at its end while it's empty, its clear once
something's typed (`SearchField`'s `emptyEnd`). Words are searched; a web
address is checked as a link (`looksLikeLink`), never searched: pasted, at
once; typed, on the Search key. What a link has to say floats just above the
field (`KeyboardDock`'s `notice`, `LinkNotice`): a skeleton while it's checked,
then why it can't be used, with Try again when that can help. White on black, the
first line semibold, steps on lines of their own.

**Which kind.** A search that narrows the list in place when the list is on
the phone and the results are its own rows (Your words, Weeks, Quick
Check: `useListSearch`, `ListSearchBar`) — the reader
keeps their bearings, under the same plans and months. A full-screen search
with its own results when the search is the server's, finds words inside a
plan, and shows why each matched in rows denser than the list's own cards
(Plans). Both put the field on the keyboard with its close beside it, so they
read as one search. A search in place filters a render behind the typing
(`useDeferredValue`), never on a delay, and looks through text built once as
the list arrives — never lower-cased afresh on every keystroke.

Header icon buttons are white with their hairline edge, never a grey fill.
They arrive with their page (`headerButtonEntrance`); on a page that slides
up — the first page of a stack opened on top: New Plan, the Study, Plan
complete — they wait out of sight until it's up (`usePageUpOf`, at most
700ms), so their entrance is seen, never spent on the way.
Two side by side share one pill (`HeaderButtonPill`, iOS's grouped toolbar
without the glass). A field on the keyboard sits in `KeyboardBar`: 8pt from
the screen's edges and the keys, rising and falling with the keys on their own
duration and curve (`useKeyboardLift`, on the UI thread — never
`LayoutAnimation`, which a modal sheet doesn't honour), the page running on beneath it, behind it
and the gap below the page's edge tint at `edgeFade.peak`, ending flush with
the field's top — so what scrolls under shows faintly.

A search is full screen and fades in with the keyboard up (Plans' search,
`/plan-search`): the field (`SearchField`) sits on the keyboard with the close
beside it, 8pt from the screen's edges and the keys, and the results fill the
page from the top — compact rows, small artwork, titles regular up to two
lines, the whole row tappable. The words found are black and medium, the rest
of a title holding them the supporting grey (weight alone is too faint). Under
the title, one quiet line says why it matched — the church when the title did,
else where the words were found — and where the plan stands ("Day 2 of 7"),
so plans of one title are told apart. The words are debounced before they're
searched. Rows already shown that still match stay mounted while the next
search is out and glide to their new place when it answers (`motion.results`,
`Animated.FlatList`'s `itemLayoutAnimation`); only a screenful fades in as
they're found — rows further down are drawn as they near view, unseen as the
results came; a skeleton in the rows' shape shows only when there are none
to keep. A
field's clear is iOS's: a small grey-filled `CircleX`.

## Loading, errors, footers, and images

These hold on every screen; a screen that breaks one is unfinished.

- **No spinners after launch, and no full-screen loaders.** Launch is the
  native splash, then `LoadingScreen` — the same wordmark on white — and
  nothing else. Content on its way is a skeleton in its own shape (`Skeleton`
  with `Bone`s and `SkeletonLines`; `ContentPending` only where nothing has a
  shape yet), breathing gently, still under Reduce Motion. A skeleton never
  snaps away: it hands over through `SkeletonHandoff` (fading out over the
  content as the content fades in), around a part of a page or, with `fill`,
  a whole pending screen. The one `Spinner`
  marks a step under way in a list of steps (the generation sheet). A button
  never spins: while its action runs it keeps its words and ignores a second
  press, and where it can it doesn't wait at all (Create plan closes New Plan
  at once).
- **Never a dead end.** Every error offers a way out — Close, Back to plan,
  Back to Plans. Retry is offered only when trying again can help (the server
  couldn't be reached), and always beside a way out (`NotFoundScreen`'s
  `secondary`, `ScreenLoadError`'s `leave`). An answer from the server — a day
  not open yet, a plan that isn't there — is said plainly, never retried.
  Don't navigate into what's known to be locked: show it where it is. A way on that
  isn't open yet ("Day 3 tomorrow") waits: a lock, `CompactButton`'s `waiting`
  tone or `FloatingButton`'s `waiting` — opaque `waitingFill` with
  `waitingInk`, no edge of its own. Never translucent, and never the white or
  black of a button that's ready.
- **Both ends fade, the same way everywhere.** See Scrolling pages: the
  header over a `TopFade`, the way on in the dock on the tab bar's tint. A
  custom floating bar uses `FloatingBar` or `DockTint`, never its own fade.
- **Navigation never waits on the network.** The launch warms everything a
  main page or plan page reads (`LaunchWarmup`, ADR 0058): every plan's
  details and the phone's answers for it, Progress's lists, the remembered
  planets and plans opened. All of it is kept for the session and refreshed
  as the app comes back to the front. Every tab is built behind Home at launch
  (`lazy: false`). A page reading a new kind of data gets an options factory
  shared with the warm-up. Warm what the reader is about to open beyond that
  (`usePrefetch` in `@/core/api/prefetch`): a day from its plan.
- **Images go through `expo-image`** (`VideoThumbnail` for artwork), cached in
  memory and on disk; artwork about to be seen is warmed with `prefetchImages`
  (`@/core/images`).

## Page entrances

A page whose parts arrive in turn (the Daily Study's) wraps each part in
`PageEnter` (`src/ui/atoms`): a Reanimated CSS animation declared in its
style — fading in as it moves left into place, never up or down, a beat
behind the part before (`motion.pageEnter`). It plays on mount, so the page
is keyed (`key={pageIndex}`) to play it again; never trigger an entrance from
an effect, a key comparison, or an animation callback. Reduce Motion keeps
the fade and drops the movement.

## A page that fits the screen

A page that fits the screen and never scrolls (`ScrollScreen fixed`) is a
plain view between the header and the tab bar, not a scroller: a part that
takes what's left (`flex: 1`) — The Word's passages, Your words' reflection,
Quick Check's question — is held to that room, and scrolls on its own.

## Rows

A tappable row in a list card — Settings' groups and choice lists, About's
lists, Daily reminder's time, Progress's rows, The Word's passages, Study's
step rows — is at least `controlHeight.row` (64) tall, leads with its icon at
`iconSize.row` (20) and ends in a chevron at `iconSize.chevron` (18). A
popover's options are a menu's (48), not rows. A chevron inside a pill (the
week's dates) is `iconSize.pillChevron` (14).

## Showing what's picked

What the reader has picked is shown in black, everywhere: a chip or tile
(filters, the paper swatches, the day count, the week's days)
gets the black outline (2pt, `text`), sliding to each new pick; a row in a
grouped list (Bible translation, Text size) ends in a black check, as iOS
Settings does; several picked at once (Daily reminder's days) are filled black
circles with white letters; a scale's marker is black. Red never means
picked: it's "this one, in view" (The Word's chart, Your words' timeline, Quick
Check's caret) and a switch that's on. Every change of choice gives a
selection haptic, Settings' included.

## Cards

Every card is a `Card`, and its `kind` sets its corners and the room inside it
(`cardStyle`), so every card of a kind matches:

- **`list`** — rows (Settings' groups, About's lists, choice lists, a row with a
  switch or a time, Progress's rows, week cards, module cards, Quick Check
  results): 24 corners, nothing inside the card; each row brings its own 16.
- **`content`** (the default) — a block to read or act on (callouts, the next
  day, Plan complete, takeaways): 28 corners, 20 inside.
- **`feature`** — a page's one big card (Start here, the Quick Check question,
  the sermon clip): 32 corners, 24 inside.

A picture running to the card's edges turns the inset off (`inset={false}`)
and pads only its words. A shell `Card` can't draw — art-led (a sermon result) — takes its corners from `cardStyle`.
Never a corner or inset of a card's own. Edges: `containerBorder` round
anything on the page; `hairline` only on chrome floating over content (the tab
bar, header buttons, Study's nav); `divider` only between rows; `text` is the
selection outline.

## An outline means it does something

A card on the surface fill (`Card`) keeps its `containerBorder` outline only
when it is there to be acted on: the card itself is tappable, it holds a
control (a switch, a time, a button, a pencil), it is swiped, or pills hang
from it on lines (`ModuleActions`). A card that is only read — a passage, a
tally, a stat, a callout, a preview — is `Card edge={false}`: the fill alone.
A card drawn by hand counts too; better, make it a `Card`. `AboutRows`
works it out for itself: outlined only when one of its rows goes somewhere.

## Pressing anything

Nothing changes when pressed — no row, no button, no pill. No grey flash, no
highlight, no dimming: it stays as it is and does what it does, the haptic and
what happens next being the feedback. Never give a `Pressable` a style that
depends on `pressed`.

## Buttons and pills

Every tap is at least 44×44pt (Apple's minimum), however small the control is
drawn. **A button that's off is solid, never see-through** (`Button`,
`FloatingButton`): the faded black made into a colour of its own
(`controlPrimaryOff`, `controlFloatingOff`), never opacity, so the page never
shows through it. A standalone button is drawn at 44 (`CompactButton`, `PillButton`,
`IconSquareButton`, a card's hung pills). An inline pill — a chip, a value, a
label that opens something (`FilterPills`, Daily reminder's time, the week's
dates, the Bible translation pill) — is drawn at `controlHeight.pill` (36) and
tapped at 44 through `pillHitSlop`. The app's one chip is `FilterPills`; Fun
keeps its own (`CategoryChip`).

## Controls are ours, never iOS's glass

On or off is `Toggle` (`src/ui/atoms`), never react-native's `Switch`; a value
picked from a control (a time) opens in `Popover`, never a native compact
picker's own popover. Every floating container is `Popover`, so all of them
share one look and one motion.

A change saved optimistically never disables the page's controls while it's
out — a control greyed for the moment a save takes makes the whole page
flicker on every change. Ignore a second tap in the view model instead.

## Options behind a switch

When a switch turns a feature on (Daily reminder), what it governs is shown
only while it's on: each part is wrapped in `Reveal` (`src/ui/atoms`), mounted
with the switch on. It cascades in from the top — fading, drifting
`motion.reveal.fromY` down, a beat behind the part above — and fades out all
together, quicker, when turned off. Never a disabled, greyed-out section.

## About pages and Settings subpages

Every Settings subpage composes `SettingsSubpage`: the bar (Back, the page's
title beside it), a body whose blocks are `gap` apart, and a page that ends
24pt above the floating tab bar. The gap lives on the body, never between the
last block and the foot. A page's closing line (an effective date, a note on
what a setting does, what to leave out, a motto) is its `footnote`, never a
line hugging the block above or at the top of the page: one style on every
subpage — left-aligned, `rowDetail` (15 on a 22 line), the supporting grey,
inset 19pt so it lines up with the words inside the cards — set well apart at
the foot, at the bottom of the screen on a short page.

About's pages (Meet the creator, How plans are made, Privacy policy and its
pages, Contact support, Request sermon removal) are built only from what the
rest of the app already uses — never a hero, an eyebrow, or a device of their
own:

- **Open** with `AboutLead`: the app's page title (`SFProTitle "screen"`), then
  a line in the Study's reading type and grey (`SFProBody "reading"`,
  `textInactive`).
- **Sections** (`AboutSection`): the Study's paragraph heading
  (`SFProTitle "step"`), paragraphs in the reading type.
- **Lists** (`AboutRows`): Settings' own soft card, hairlines between rows;
  a quiet icon, the row's name in the **regular** weight, its description in
  `rowDetail` (15 on a 22 line), a chevron where it goes somewhere.
- **One strong line** (`AboutCallout`): serif standfirst on a soft card, as the
  Study sets Scripture.
- **Forms**: `SettingsField` (a line is the app's `InputField`; a message, a
  taller box with its count), `FilterPills` for a choice, the app's `Button`.

A group's title over its card — Settings' groups, Weeks' months — is one style: `SFProBody` `label` in the supporting grey
(`textSupporting`), never the muted one, so a long list can be scanned by them.

Row and option labels across Settings are regular, never medium — iOS
Settings' weight. Medium is for titles and headings; semibold only on buttons.

## Progress

Progress is "Progress.", then the reader's
plans as a shelf of small artworks to pick from (`PlanShelf`, its room kept
empty with one plan), then the plan shown, straight on the page
(`PlanFeature`): its title and church (room always kept for two lines and
one, so nothing below moves), SundayBest's plan object centred and as large
as the screen allows (`PlanetRoom`) — the same size for every plan, whole or broken open — then
its foot: "Your story" (into What you covered), plain words in ink led
by lucide's `Play`, set at the words' weight, so it says it's something
to watch, with no fill: it captions the planet, which opens the film too
(`CompactButton` `plain` `typeset`, `ExploreFoot`), centred under the
planet. A whole planet is drawn 6pt larger and 6pt lower than one broken
open (`PlanetRoom`'s `growUnbroken`), into the air the pill needed. How far in is on the church's line, opposite it
in the same tracked capitals ("3 OF 7 DAYS", "FINISHED"; `PlanFeature`'s
`facts`), the church shortening first. The foot keeps the room of one
unseen line of text, so Your story floats centred on it, reaching evenly
above and below, taking none of the page's room, and is tapped there too.
It and a tap on the planet itself (kept from VoiceOver) both open the
film, over Progress, never a route and never iOS's zoom (ADR 0059, round
6). Progress draws its one planet over its own page (`ProgressPlanet`) and
the film under it, so it's the very same planet throughout. Tapped, a
whole planet spins at once, as Day complete's does, while the film's first
colour pours out of the planet, covering the screen by the spin's halfway
(`FilmFlood`), the tab bar stepping away. A broken-open planet doesn't
spin: its own mist comes alive instead, every part of it drifting and
billowing like smoke from exactly where it is, letting go quickly like a lid
lifted off it;
only the mist moves (`drawSmokingMist`, `mistSmoke`, round 9). Any planet grows slowly a fifth
larger from the tap to the spin's end (never a bounce), and shrinks back as
the film closes. The plan's name then types in at the foot of the screen as
the story does, centred, in ink. Closing draws it back into the planet.
The planet's top is pinned: it grows downward. The film is tapped through as
a story (right on, always replayed; left third back, simply there,
written); a held touch lets the writing finish but nothing move on; each
scene is held 2.5s once it's all written. Its bars on white are black over faint black; its close is just
the X (`HeaderIconButton`'s `bare`).
The foot sits 2pt up into the air under the planet's room, and the totals
12pt further than the page's gap below it (the planet's size is settled:
any change of room under it comes from that air, never from the planet),
so this plan and every plan's totals read as apart. The
shelf's thumbnails are 80 wide and the three rows set tight (8pt above and
below, at the row's 64), so the page fits every iPhone.
It opens **What you covered** (ADR 0059): the plan told back as a short
film over Progress, playing by itself — colour fields, the words typing in
(`src/ui/ribbon`), each colour blooming out of the planet, the planet only
where it starts and on its end card — Progress's own planet, never moving — a finger held to hold it, dragged down
or the X to leave. Its story is told plainly, one screen a day ("Day 3 was
about…"), and it ends on its closing and the end card (the plan's name and
its numbers, Done and Share): it asks nothing (ADR 0059, 2026-12-26). Every
motion in it reads the film's clock on the UI thread: a scene is mounted
ahead and never rebuilt, so a colour never pops in late. The shelf's plan shown is ringed in black
(`FramedThumbnail` `picked`). The three rows sit at the
foot, on no card, under "PROGRESS TOTALS" in ink tracked capitals (never
the paint: it's the calmest thing on the page), since they count every
plan, not the one shown. Each is led by its number in the serif, even at
zero, the page it opens named under it (`describeTotals`): "61 passages"
over "The Word · 23 books"; "14 reflections" over "Your words · on this
phone"; "4 Quick Checks" over "31 of 40 remembered" ("None taken yet").

**The plan object is the plan's own** (ADR 0057; `usePlanPlanet`,
`planSculpture` in `@/entities/sculpture`): a white plaster planet turning
about once every 90 seconds, lit from the upper left; each step finished
grows that day's carvings, and the words cut round it are each day's
Scripture references and its title — or, once a reflection's written for
the day, the reflection in the title's place. Its shell cracks as the plan
goes on and breaks open when it's finished, over 2 seconds: the pieces part
— spreading further across into the page's spare width, up to a fifth wider
(`spreadFor`) — a red mist, and the cross rises from below and settles. Its
edge is lit red as far as the plan's done. **Each plan plays only what
hasn't been seen** (`usePlanetsSeen`): the phone remembers how each planet
last looked anywhere, and Progress plays from there — carvings, letters,
cracks and the red line together, at its own calm pace — once, then rests.
Coming from Day complete there's nothing new, so it simply sits there; a
plan never seen rests. One already open is simply there, never fading in,
once its look and cross are ready — its pieces drawn live until their
images come; if either hasn't come `enterWaitMs` on, it's there anyway,
drawn as it is, and says which (`useOpenEntrance`'s `onLate`). Still under Reduce Motion. What follows describes the rest as it was.

Progress is a week of study (`/v1/me/week`), built only from the app's own
parts: the week's head (source and dates in the tracked mono label, the title
in the serif), its seven days as a `DayTileRow` with the springing
outline for the day picked (never a dot), the picked day's panel — fixed in
height — showing one passage at a time (its key verse in the Study's
Scripture face and what the reader wrote, from the phone; or ready, still
here, or opening), the Study's step bars for several passages, and Settings-
style rows of what's gathered in all. A day is studied only when a passage was
finished on it; reading a missed day later doesn't fill it. The page fits
the screen and never scrolls (`ScrollScreen`'s `fixed`): the day panel takes
the room the rest leaves, and the rows end 24pt above the tab bar. The week's
dates (dark, semibold, on Daily reminder's soft pill) open the weeks: up to
eight, a list in the app's `Popover`; past four, the full-screen weeks
(`/weeks`), zooming out of the pill (`Link.AppleZoom`) — its title "Weeks"
and Close, a search beside the close from eight weeks (`ListSearchHeader`,
its field on the keyboard), years as Plans' filter pills, months, and each week a card with everything that helps
place it (artwork, title, church, passages, the first thing written, days
studied). A card opens the app's `PopoverMenu` with the tab bar's own icons:
see the week on Progress (`Flame`), or open one of its plans (`LibraryBig`).
Swiping the days moves between the same weeks. In development builds, a
Preview button steps the picker through made-up histories. No streaks, counts
in the strip, or guilt states. Copy states facts, never guesses.

**Progress's three pages are one family** — The Word, Your words, Quick
Check — built to one anatomy (`ProgressListPage`, `ProgressEntry`), so only
the content changes between them. Progress → a list → a page pushed from an
entry (the drill-down iOS uses; Back returns to where the reader was). A list
keeps the tab bar and ends clear of it (`useListFoot`); a search open on it
steps the tab bar away, so its field rests in view at the foot until it's
closed. A page pushed from a list is for reading: the tab bar steps away
(`useHideTabBar`) and it ends clear of its dock or the screen's foot.
**Built to be read without strain**: anything read is 17pt or more (`body`,
`bodyLoose`, `reading`); 15 and 13 only for facts and labels. Two weights:
regular to read, semibold for what a list is scanned by (`bodyStrong`, Söhne
17/26: a book's name, a question). Ink for anything read; `textSupporting`
for facts; `textMuted` only for what's locked or disabled. Capitals only for
the one small label line; facts are written as said ("31 of 40 correct · 4
Quick Checks"). Sans 17 on 26, serif 17 on 27; one set of gaps
(`progressSpacing`: 8 label, 10 body, 8 meta, 20 round an entry, 24 between
parts). **A list**: Back and its title, a plain line saying what the page is
(`ProgressHero`'s `description`, 17pt, one line on the narrowest iPhone), 24pt,
the whole Bible (`BibleLines`, or The Word's `BibleMap`) faint until marked in
the page's colour with Genesis · Matthew · Revelation under it, and its facts;
then its sections — a plan's (`PlanSection`, its `PlanFolio`) or a
Testament's — each one's heading held at the top while it's in view and
pushed off by the next heading as they meet, so the next is held the moment
the last is out of view and something's always held (`usePinSections`, a `PinnedHead` each, measured from
right inside the page's sections; the lists are `ScrollScreen`s, short enough
not to need FlashList), so the reader always knows where they are. A held
heading is drawn in the frame's `held` layer, under the header: the header
and its Back always stay on top, and nothing is held while the page is at
its top. **A page**: Back and its title; the plan's folio at the
top (`PlanFolio`: the one artwork size, 56pt, its corner 4pt — small artwork
rounds less, `FramedThumbnail` — no ring, its name in Söhne semibold 15); its
label held at the top as it scrolls with the plan's name over it
(`PinnedHead`'s `overline`); the content whole; "Open Day 3 ›" last in an
entry (`OpenDayLink`, 44pt); one black button in the dock when the page has
one way on. Opened over Plan complete, each holds that plan only.

The Word's row opens The Word (`/progress/word`): the Bible as 66 lines, each
as tall as its book is long, dark where a passage was finished
(`BibleMap`): pinched to zoom about the fingers, dragged along, a finger on
it naming the book under it, and a tap opening the nearest book read; the
page's back swipe held while a finger's on it. Under it,
"23 books · 61 passages", then the books read under OLD TESTAMENT and NEW
TESTAMENT, in Bible order, each "Romans" (semibold) with "4 passages" at its right, its
latest passage's words (four lines) and that passage's reference under them,
as a quote's — no label line. A book opens its page
(`WordBookScreen`, `wordBookHref`): Back, the book's name, and at the right the
Bible translation pill (`TranslationPill`, opening Bible translation where the
reader is); then each plan it
was read in (the latest first; one no longer the reader's as AN EARLIER PLAN,
without artwork), its passages by day — "DAY 3 · ROMANS 5:1–5", the words
whole, Open Day. No dock: a book is often read in more than one plan.

Your words' row opens Your words (`/progress/words`): the reflections written
on this phone — never uploaded — the questions, passages and studies from the
server (`/v1/me/reflections`), what was written and the lines added later
(`reflection_lines`, one a day, the original never edited) only from the
phone. The Bible in red where something's been written, "14 reflections · on
this phone" under it; a search in the header from two; each plan written in
(most lately first), its reflections by day, each built to be scanned: the
question whole in semibold, two lines of what was written in the serif
italic opening on "“", and "Day 3 · 2 notes" — no date. The reflection's page
is where it's re-read. Before anything's written, the Bible still whole, then
"Nothing written yet". A reflection opens its page (`ReflectionScreen`,
`reflectionHref`): Back and "Reflection"; the folio; then the reflection as a
ruled section, its "DAY 3 · ROMANS 5:1–5" held at the top as it scrolls —
what was asked in the question face, "YOU WROTE · THURSDAY, SEPTEMBER 24"
over the answer in the serif italic, each note added since under "NOTE · SEP 27",
and a quiet "Open Day 3 ›" to the day's Reflect step. The tab bar steps
away; in the dock, one black button, "Add a note" ("Edit today's note"
once there's one): the sheet over 95% of the screen (`ReflectionSheet`,
`BottomSheet` `heightRatio`) — the reflection read back and the Study's
answer box for today's note, the keyboard up, saved as typed; Done rides
the keyboard (`KeyboardBar`), the X puts back what was there. A page that
opens a writing sheet sets `keyboardShouldPersistTaps="handled"` on its own
scroll.

Quick Check's row opens Quick Check (`/progress/quick-check`): a list, then
a day's review — the drill-down iOS uses, every step a plain push, Back
returning to where the reader was. **The list** (`QuickChecksScreen`):
`ScreenHeader` (Back, "Quick Check", a search beside it from ten Quick
Checks, its field on the keyboard); its picture first (`QuickCheckHero`): the
whole Bible as 66 lines (`BibleLines`, in `@/entities/scripture`), always all
of them, faint until marked, each book filled green with the questions got
correct there and amber with those missed (each question at its own verse,
else its day's passage) — a picture, not a control — and under it the facts
as written, "31 of 40 correct · 4 Quick Checks". Then each plan
begun (never a sample or archived, only with Quick Checks) as a magazine's
section (`QuickCheckPlanSection`): a hairline, its artwork small beside its
name in tracked capitals, then every day in order, 1, 2, 3, straight on the
white page with a divider between — no card. A plan with a Quick Check
waiting to be taken comes first, then the one taken most lately. A day
(`QuickCheckDayRow`, a `ProgressEntry`) is one of: taken — "DAY 3 · ROMANS
5:1–5", its title, its capsule small and "8 correct · 2 missed", opening its
review; ready to take — `DAY 2 · READY TO TAKE` in red over its title, and a
black "Start" (`CompactButton`) in the chevron's place, the entry and the
button sliding its Quick Check up; under way — `IN PROGRESS`, "Continue";
waiting on its study ("DAY 4 · AFTER THE DAY'S STUDY") or its date ("OPENS
TOMORROW", "OPENS FRIDAY", "OPENS OCT 9") — quiet grey, a lock, never pressed. Opened over Plan complete
(`/study/[planId]/recall`), only that plan, its reviews opening there.
**The review** (`QuickCheckReviewScreen`, `quickCheckReviewHref`): Back and
"Day 3"; a folio — the plan's artwork small, no ring (it isn't tapped), its
name in tracked capitals (`QuickCheckFolio`); then the day as a ruled
section — "DAY 3 · ROMANS 5:1–5", its title in the serif (`SerifTitle`
`feature`), the capsule and "8 correct · 2 missed" — and every question as
Day complete reviews it. As it scrolls, the day's label holds at the top and
the score joins under it (`PinnedHead`). The tab bar steps away; in the
dock, one black button: "Retake Day 3" (a fresh attempt, on its Quick
Check's launch), or "Continue Day 3" for a retake left part-way. (The dot
blocks, `QuickCheckBlock`, are kept to bring back.)

## Milestone pages

A page that marks a moment between steps — a Quick Check to start or its
score — composes `MilestoneScreen` (`src/ui/organisms`). Day complete and
Plan complete are the plan object's moments and are built around it
(below). It owns every position and gap (Day Complete set them:
the mark 96pt below the safe area, then 20 / 8 / 20 / 32 / 16); a page passes
its mark, title, subtitle, badge, content, and footer, never spacing. A header
on one is only its close — no title — and floats, so it never moves the mark.
Every flame in the app is an outline.

A day ends on one page. With a Quick Check, the last study step reads "Quick
Check", and its start page is the bridge — the Study's step bars as its mark,
"Today's study is done.", the facts (questions, about how long; what it's for
the first time), and "Start Quick Check"; its close leaves it waiting on the
plan. Finishing the last question scores it and completes the day at once,
then goes straight to the day's finish page (`DayCompleteScreen`). **It
opens on the planet alone** (`useFinishIntro`, `motion.finishIntro`; Plan
complete opens the same way): nothing else on the page, the planet rises
from the screen's foot over 1.5s, growing from small to as large as the page
is wide in its middle; there its change plays (held until it's arrived,
`held`). On Day complete it quickens as it arrives, and the moment it's
there the day's markings are made over 1.8s while it turns once in 1.8s,
every new mark crossing its face (`finale`), its red edge light reaching on
from where it was with them (`litFrom`); it slows back to its own turn
as it settles, 0.3s after the markings are made, over 1.4s. Plan complete's
planet bursts without quickening. Then it settles
into its place on the page, the words above the screen's middle come down
into place and those below it rise (`Arrive`, a beat apart), and the dock
rises as the tab bar does. The page can't be scrolled until the dock is up.
Under Reduce Motion the page is simply there.
**Its first screen is the moment**, filling the room between the top and the dock
(`DayHero`): the plan's planet — opening as wide as the page, it settles
to three quarters of its width, and rests while it's scrolled out of view
(`useScrolledPast`) — what the day grew playing once; under it, centred,
"Day 3 done" and the day's study title — nothing else. The day that finishes
the plan never comes here: it goes straight to Plan complete. No week strip — days aren't studied on fixed dates —
and no facts line. **The dock is one bar** (`DayCompleteDock`,
`ScrollCueBar`), on solid white while the page is at its top, the white
fading to the dock's own fade as it scrolls: at the left,
about seven tenths of it, "TODAY IN REVIEW" in tracked capitals and a
chevron that, once the dock has risen, drifts slowly down and back without
end, with no fill — tapped, it taps (`tapFeedback`) and the
page glides one screen down to the review over 0.6s (`useScrollGlide`,
`motion.scrollCue.pageMs`); it fades as the page leaves its top and comes
back there — and at the right a small black Done. **Below,
the day in review**, set as a magazine's sections (`RuledSection`: a
hairline, the name in tracked capitals): first THE SERMON, one row
(`SermonRow`) — its artwork in a thin light ring (`FramedThumbnail`
`tappable`, 72pt), its title and church, a chevron — tapped for About this
plan without Reset or its tab pages; then THE PASSAGE (its heading and key
verse whole), YOU WROTE (the reflection whole), QUICK CHECK, UP NEXT. The
Quick Check is set for reading, not grading: under its name, the capsule
(`QuickCheckCapsule`, in order) and "8 correct · 2 missed"; then every
question in order (`QuickCheckEntry`), ruled apart, each the same four
parts in the same order, one look each: a label line in the one label style
(tracked capitals, ink: "01 · FROM SCRIPTURE", the grade opposite in green
or amber, "NOT ANSWERED" in ink); the question in the quiz's own question
face (`SerifTitle` `quiz`), a verse to finish whole with its word in green;
the answers as the quiz drew them once checked (`QuickCheckAnswer`: flat,
never raised) — a missed one's choice on amber with a cross over the correct
one on green with a check, one green row when it was got right; then WHY
and the reason in the reading face, the verse it rests on quoted from the
day's own Scripture (`quoteVerses`) in the same face, hung from a rule, its
reference under it in the label style (`QuickCheckWhy`). Nothing folds away
and nothing sits on a grey fill. The question reviewed (`QuickCheckReview`)
is the same on Progress's Quick Check card. Every word is in ink, never
faint: it's read, not skimmed. As the Quick Check scrolls by, its
heading is held at the screen's top as iOS's section headers are
(`PinnedHead`): from where it reaches the top, then its score (the capsule
and "2 correct · 7 missed") joins under it as the real one reaches that slot,
then "YOUR ANSWERS" under that as it reaches its own — each drawn as its twin
on the page and measured from the section's body, so the page's own lines
seem to stop and stack — until UP NEXT pushes it up and away; on the
page's own top backdrop, VoiceOver reading the heading where it is. Only the
Quick Check is held: the other sections are a screen or less. Done slides the study away, back to where it
was started — the plan, when it was opened from there. One success haptic,
when the day completes.

Plan complete is laid out as Progress is, so the plan is met there as it'll
be found on Progress: "Plan complete." at the top left and its close
opposite; the plan's title and church; its planet — the first time, it
rises in, the whole last day plays as it turns quickly, it slows, breaks
open and the cross rises; after that the page is simply there, the planet
open; Reset plan (white: asked first, then the plan's taken back to its
start and Plan complete closes onto where it was opened) and Share (black,
its icon; sharing is to come, so it does nothing yet) under it; and Progress's three rows counting this plan only, numbers first and with no
heading (they're this plan's, not totals), each opening its page
for this plan over Plan complete (`planPageHref`: `/study/[planId]/word`,
`/words`, `/recall`), with no list of them all. It fits the screen. No
streak, no stat cards.

A finished Quick Check, opened again, shows its results with two buttons on
one row: "Take it again" (`RotateCcw`, soft) on the left, "Done" on the right.
Taking it again starts a fresh attempt (`POST /v1/quizzes/:id/retakes`) at
question 1 — the finished one counts until the new one is done, and the day
stays done. A retake, finished, shows its results there, never the day's
finish page; Done slides it away, back to where it was opened.

## Right and wrong

A right answer is green (`correct`); a missed one is a deep amber
(`incorrect`) — "not yet", never the brand red, which means only "this one"
and "now" (`accent`). So red never says "wrong" anywhere, and amber says
nothing else. A missed question is an amber dot, as a remembered one is green;
a question never answered, a grey dash. A verdict panel leads with a solid mark in its colour —
a tick, or an X — beside "That's the one" or "Not quite".

## Haptics

One vocabulary, from `@/core/haptics/haptics`, called by the view-model hook or
feature component that owns the intent (never from `src/ui`, which can't reach
`core`):

- `selectionFeedback()` — a choice **changes** (a filter, a day, a size, an
  answer picked, a passage opened or closed on The Word). Silent when the same value is picked again.
- `tapFeedback()` — starting or moving through something (Continue, Start, Next,
  Create my plan, the tab bar).
- `successFeedback()` — an accomplishment (a day finished, a right answer, a
  Quick Check done, a plan built).
- `warningFeedback()` — a wrong answer checked. `errorFeedback()` — something
  failed (a link that isn't one, a build that broke).
- RISE only: `paintFeedback()` (the brush landing), `popFeedback()` and
  `burstFeedback()` (a clean pop; a black burst), and `surgeFeedback(level)`
  — the buzz building through each pair's last 1.5 seconds and stopping dead
  at the line. Home's game card is silent.
- `dropFeedback()` and `splashFeedback()` — the launch intro only: the letters
  reaching the pool (medium), and the pool erupting (heavy).
- `beatFeedback()` — "What you covered" only: each scene arriving, soft.

Navigation — back, close, rows, settings — gets none, as in iOS. One press, one
haptic: if an outcome buzzes, the press that caused it doesn't also tap.

## iPhone only

Portrait, iPhone, from 375pt wide (SE, mini) to 440 — and as short as the
SE's 667pt, the screen every page is checked on first. No iPad layouts, no
web-only APIs, no `Platform.OS === "web"` branches. Respect the safe area by composing `Screen` rather than reimplementing
insets.

## Do not

- Do not reach for a new dependency for something `react-native` already does.
- Do not put business logic in a component; it belongs in the slice's hooks.
- Do not add an animation without checking `prefers-reduced-motion` behavior.
- Do not hand-tune a new spring. Take one from `motion` in `@/theme`: `slide`
  for an outline moving to what's picked (the day rail, the paper ring, the tab
  indicator, Plans' filter), `snap` for a marker that must land dead still (the
  text-size dot), `sheet` for a sheet (`sheetFling` when flung down: let go,
  it carries on at the finger's speed with no pause, as iOS's do), `follow` for something that trails the
  scroll at a little distance (Home's artwork in flight). The entrances keep their own tuning
  until they're redesigned.
- Every sheet with the grabber bar drags down by its top — the bar, the
  title and round them — as iOS's do (`BottomSheet`, `useSheetDrag`): it
  follows the finger, closes past a quarter of its height or on a flick
  down (as a tap above it does), and otherwise springs back. Its content
  stays for scrolling. Never a grabber on a sheet that won't drag.
- Do not draw a sheet or menu with `Modal`'s own `animationType`: compose
  `BottomSheet`, or `Popover` (`PopoverMenu` for a menu), which slide and grow as iOS's do and stay
  mounted while they leave (`usePresence`).
- Do not use a warm grey for a line or fill. Edges are `containerBorder`, row
  lines `divider`, tracks `progressTrack` (see `src/theme/README.md`).
