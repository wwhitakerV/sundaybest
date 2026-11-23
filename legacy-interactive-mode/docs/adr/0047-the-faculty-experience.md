# ADR 0047 — The faculty experience: scrolling into the sculpture

- **Status:** Accepted, on trial
- **Date:** 2026-11-02
- **Deciders:** @wwhitakerv
- **Amends:** ADR 0046 (how a faculty opens on the journey board)

## Context

The bottom sheet broke the journey's continuous feel.

## Decision

- **On the journey, a faculty opens by scrolling into its sculpture.** The zoom follows
  the finger exactly and reverses exactly, scaling the page evenly round the sculpture's
  centre. The sculpture fades as it grows, gone by about 2×, so it's never distorted or
  blurred. A tap on the sculpture, or the footer's action, plays the same zoom.
- **One page at a time, set left for easy reading,** every word at one size (`standfirst`).
  The day screen stays centred: that's a title page, and this is a page you read. A page's words
  are never seen before they write themselves in, as the welcome's do. Only sliding back
  finds them simply there. Re-opening from the track writes them all again.
- **A scroll during writing, either way, only speeds it up** (about 4×), so nobody's held
  up and nothing appears without its reveal.
- **Long text splits on the phone (`faculty-pages.ts`),** measured in its font, width and
  text size: at sentences, a sentence too long at its clauses, then by words. Stored text
  never changes, and the pages joined back are its words exactly. That's tested.
- **A vertical pager** above and below the page, down the words' left edge as a margin line,
  in the track's pencil: read pages always shown, muted; those to come fading in once writing
  ends, darker, under a red arrow, the page's one touch of colour.
- **Inside a faculty the header holds only Back.**
- **Done is the only way on,** in the lower pager's place on the last page once it's written. Scrolling there
  stretches and springs back. It records the faculty and zooms out with the next one in
  focus, one scroll from opening.
- **Nothing scrolls past a faculty still to do.** Finished faculties and locked days
  glide by. A throw on from a day's screen carries past what's finished to what's next.
- **The sheet stays only for the stage (v2) and track (v1),** behind the developer menu.
- **The typing moved to `src/ui/ribbon`,** its second user having arrived. Its haptic now
  comes from the caller.

## Consequences

- All Skia drawing is built once on the JS thread; the zoom only moves and fades it.
- Every letter being written is its own animated view, so only the page being written
  uses them; read pages are plain text.
- **Tests are owed,** as the user asked to see this first: `journey-motion`,
  `journey-stops`, `faculty-blocks`, Done. `faculty-pages` has its tests.
