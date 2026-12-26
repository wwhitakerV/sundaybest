# ADR 0061 — Discover on New Plan

- **Status:** Accepted
- **Date:** 2026-12-14
- **Deciders:** @wwhitakerv

## Context

New Plan opened on "Paste a sermon link", with search behind a switch, and an
empty search showed nothing until something was typed. The server already
keeps every sermon anyone has resolved (with its artwork) and which ones were
built into plans, but none of it was shown. The product owner wanted the Plus
screen to work as iOS's Search does: easy to make your own, and showing what
others are searching and building, always fresh.

## Decision

**One field.** New Plan's first step is "Find a sermon" and one search field:
"Search or paste a YouTube link". Words are searched; a web address
(`looksLikeLink`) is checked as a link, never searched. While the field is
empty, Paste sits at its end; once something's typed, its clear does. The
paste-only page and the switch between the two are gone.

**The landing,** before anything's typed, in sections shown only when they
have something:

1. **Recent:** the reader's last five searches, newest first, with Clear. They
   live on the phone only (`recent_sermon_searches`, in the device database,
   wiped with the rest) and are never sent anywhere. A search is kept when
   it's submitted, or when a sermon it found is opened; a link is
   never kept.
2. **Trending:** up to six terms other people searched this week.
3. **The gallery** (amended 2026-12-14): every sermon SundayBest holds that it
   can offer, as thumbnails alone, every sermon once on the screen:
   - **For you:** a shelf of sermons from the churches of the reader's own
     plans, then ones their recent searches name in whole words, leaving out
     sermons they've used. Worked out on the phone from what it already
     holds (`logic/for-you.ts`), so nothing about the reader is sent.
   - **Popular:** a shelf of the sermons most built into finished plans,
     then the newest.
   - **New:** a shelf of the sermons most recently added.
   - **More sermons:** every other sermon, two across, newest first — so the
     whole library can be seen without searching.

   Each shelf holds twelve and skips what's above it (`arrangeShelves`).
   Tapping a thumbnail opens its sermon's page, as a search result does.

**Tapping opens** (amended 2026-12-17). A sermon used to be selected, named in
a panel at the foot, and then continued with, only for the next page to show
the same sermon again. The panel also scrolled the page to its end. Now one tap
puts the keyboard away and opens the sermon's page, which is the confirmation:
its thumbnail, title, church and length, the days, Quick Check, and "Create my
plan". Nothing is made before that button. The gallery stays mounted behind the
page, out of touch and VoiceOver, so Back finds every scroll, shelf and search
where it was.

**The search rests at the foot** (amended 2026-12-17), always in view
with the page running beneath it (`KeyboardDock`). At rest it's the tab bar's
twin: its place, height, sides and tint, since `KeyboardBar`, made to sit on
the keys over a white list, looked thin and lost over thumbnails. On the
keyboard it settles into that bar's slimmer, wider shape. It doesn't open the keyboard by itself, so the sermons come first.
With the keyboard up, an X beside the field puts it away and keeps the words.

**A link is checked as it lands** (amended 2026-12-17): one pasted whole at
once, one typed by hand on the Search key (`isLinkArrival`). A good one opens
its sermon's page. While it's looked up, and if it can't be used, a notice just
above the field says so (`LinkNotice`), with Try again when that could help; the
gallery behind never moves. An answer the field has moved on from is dropped.

**Set as the rest of the app is** (amended 2026-12-18). The sermon's page and
the search results were grey cards from before the app's editorial style. The
page now follows Plans' lead, and a result is a ruled library entry.

**Paste takes links only** (amended 2026-12-17). With none copied, or something
that isn't one, it says so in the same place and how to copy one. That replaced
the how-to card, which sat below the whole gallery where no one would reach it.

**Why a gallery.** Serving sermons SundayBest already holds saves the search
it would otherwise pay for, and a sermon already built becomes a plan by a
nearly free copy (ADR 0021). So the landing shows off the whole library
rather than a short list.

**What's on offer:** a sermon judged Christian (ADR 0060), with a thumbnail,
whose transcript isn't known to be unavailable, and that no build was ever
refused for. Every sermon stored before the faith check was vouched for as
Christian by the owner on 2026-12-14 (`drizzle/0022_vouch_existing_sermons.sql`).
That includes sermons only ever found by search, never built. A vouched
sermon carries its own version (`vouched-2026-12-14`), not the faith check's,
so it's still judged once when someone builds it, and leaves the gallery if
the check finds it isn't Christian. Sermons added since are judged as they're
built. A sermon the app couldn't read is left out of the gallery rather than
failing all of it.

The gallery used to show only sermons three or more different people had
built, so no one's plan was shown to everyone. That rule is gone: these are
public videos, and the gallery never says who built anything. Trending keeps
all its privacy rules below.

Trending and the gallery come from `GET /v1/sermons/discover` — the trending
terms, every sermon on offer newest first (up to 500, the point at which it
needs paging), and the ids of the twelve most built — answered from a
ten-minute memory on the server, and warmed at launch (ADR 0058) with the
first shelves' artwork, so Plus opens with them there. If they can't be had,
they're left out and search still works.

**Trending is built for privacy.** Raw typing is never shown to anyone else:

- Only a term a **vetted** sermon names is kept at all: it must appear as
  whole words (never part of one) in the channel or title of a sermon the
  search returned that the faith check judged Christian **and** that someone
  has built into a finished plan. A search's live YouTube results don't count
  until then, so a video titled to get words onto everyone's screen can't
  vouch for them. It's shown as that sermon writes it ("Tim Keller"), never as
  typed. This narrows what can trend to words already in sermons people
  build from; it doesn't make every such word wholesome — a backstop
  denylist is left for when there are enough people for it to matter.
- Who searched isn't stored: each row holds a keyed hash (HMAC) of the
  searcher and the term, keyed from the server's signing secret, so one
  person searching a term many times counts once. **What that does and
  doesn't protect:** the database alone — a leaked dump or backup — can't
  link a row to a device or one person's searches to each other. Someone
  holding both the database and the server's secret could, by trying every
  device against every term. A key rotated weekly and destroyed after two
  weeks would close that too; it's the follow-up if search terms ever need
  to be unlinkable from the operator.
- A term trends only when three or more people searched it in seven days, and
  rows are deleted after fourteen.

## Alternatives

- **Trending from raw search counts.** Rejected: anything anyone typed
  (a name, a mistake, something private) would be shown to everyone.
- **Recents on the server.** Rejected: they're the reader's own, and the
  phone already keeps everything personal.

## Consequences

- The server now keeps the terms people search, for two weeks
  (`sermon_search_terms`): unlinkable from the database alone, as above.
  Old rows are cleared as discover refreshes, never on the search's own path.
- Search results and the gallery never include a sermon judged not Christian.
- The whole gallery is one response; past 500 sermons it needs paging.
- New Plan's landing is one more request at launch.
