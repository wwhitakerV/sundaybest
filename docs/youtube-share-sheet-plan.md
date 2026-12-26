# YouTube share sheet plan — start a plan from YouTube's Share button

**Status:** saved 2026-12-02, not started. It's waiting on development builds:
a share extension can't run in Expo Go, and this Mac's Xcode is too old to
build one, so builds would go through EAS (ADR 0036). Build only when the user
says go, then plan it in plan mode, screen by screen.

## Why

Starting a plan today means copying a sermon's link out of YouTube and pasting
it into New Plan. With this, the reader taps **Share** on the video in YouTube,
picks SundayBest, and makes the plan there, in a SundayBest sheet over the
video, without leaving YouTube.

## Decided

- **The in-YouTube sheet**, an iOS Share Extension. The alternative was a
  hand-over that opens the app straight away; the sheet was chosen as much
  better.
- **One entry, two choices.** A single SundayBest entry in the share sheet.
  Two would show two identical SundayBest icons. The sheet has:
  - **Create plan** (the main button), which makes the plan without leaving
    YouTube;
  - **Open in SundayBest ›** (a quiet link), which opens the app's New Plan
    with the link already filled in.
- **Our own fonts and text styles** in the sheet. The extension carries its
  own copies of only the fonts it shows: the wordmark's, the screen title's,
  the serif title, the small spaced capitals and the body font. If it's built
  with React Native, it uses the app's typography components and theme as
  they are.
- **No sign-in, ever.** The sheet works with the install's anonymous identity
  (App Attest → anonymous user; see `src/core/security/attestation`,
  `src/core/security/session`).
- **Built in two stages:**
  1. **Saved for the app (option A).** The sheet checks the link
     (`checkSermonLink`) and saves the request (link, days, Quick Check) in an
     App Group both share. The app starts the plan the next time it's opened.
     The sheet says so honestly: _"Saved. It'll start the next time you open
     SundayBest."_ There are no security changes.
  2. **Starts at once (option B)**, as its own security project. Create plan
     starts the plan from the sheet using the same identity. If it can't right
     then (no signal, say), it falls back to saving it for the app, and says
     which happened.
- **How people find it:**
  - a quiet line where New Plan says how to copy a link (`NO_LINK_TO_PASTE`): _"Or, in YouTube: Share → More →
    SundayBest."_
  - a one-time tip, after the first use, on adding SundayBest to the share
    sheet's Favorites (More → Edit), the only way to put it first;
  - an App Store screenshot of the sheet.
  - No app can put itself first in the share sheet.
- **Only for links.** Its activation rule accepts one web URL, nothing else. It
  can't be limited to YouTube links alone, so other links get New Plan's own
  message: _"For now, paste a YouTube sermon link."_

## The sheet

```
╭─────────────────────────────────────────╮
│                 ─────                   │
│  SundayBest                        (✕)  │  ← text wordmark · close
│                                         │
│  New plan.                              │
│  ┌───────────────────────────────────┐  │
│  │ ▶  Walking Through the Valley     │  │  ← the video's title, if YouTube sends it
│  │    …/watch?v=Qm81xRz4             │  │  ← the link, shortened (New Plan no longer does this)
│  └───────────────────────────────────┘  │
│  ─────────────────────────────────────  │
│  Days                    ◂  7 days  ▸   │
│  ─────────────────────────────────────  │
│  Quick Check                    [ ●━ ]  │
│  ─────────────────────────────────────  │
│  ┌───────────────────────────────────┐  │
│  │        ✦  Create plan             │  │  ← dark
│  └───────────────────────────────────┘  │
│         Open in SundayBest  ›           │
╰─────────────────────────────────────────╯
```

After Create plan:

```
│  Your plan is on its way.               │  ← stage 2, when it started
│  (or: Saved. It'll start the next time  │  ← stage 1, or stage 2's fallback
│   you open SundayBest.)                 │
│  Walking Through the Valley             │  ← serif
│  7 DAYS · QUICK CHECK                   │  ← small spaced caps
│  ┌──────────────┐  ┌─────────────────┐  │
│  │     Done     │  │ Open SundayBest │  │  ← light · dark
│  └──────────────┘  └─────────────────┘  │
```

Not a YouTube link: New Plan's own message where the preview would be, and
**Close**.

**Never opened yet** (no identity on the phone, so nothing can start):

```
│  First, open SundayBest.                │
│  SundayBest needs to be opened once     │
│  before it can make plans from YouTube. │
│  We'll take you there with this sermon  │
│  ready.                                 │
│  ┌───────────────────────────────────┐  │
│  │ ▶  Walking Through the Valley     │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │          Open SundayBest          │  │  ← dark
│  └───────────────────────────────────┘  │
│              Not now                    │
```

SundayBest then opens for the first time: the intro, and its identity made
silently. It goes straight to New Plan's link preview with this sermon, its
days and Quick Check already set; the link is held through the first launch.
After that, the sheet works in YouTube every time.

## Still to decide

1. **The never-opened screen.** Button only (recommended: nothing opens unless
   tapped, which keeps to the app's rule), or the countdown the user floated:
   "Opening in 3…", with Cancel and Open now; the number only changes, nothing
   animated.
2. **Whether a launch from the sheet skips the launch intro**, so the reader
   lands on the preview at once. Recommended: yes.
3. **The share extension package.** Check Expo's SDK 58 docs for a first-party
   option before choosing a community one (`expo-share-intent`,
   `expo-share-extension`). Go through `/add-dependency`.

## Risks and checks

- **Opening the app from the sheet** (Open in SundayBest, the never-opened
  screen) uses a widely used workaround. iOS doesn't officially let an
  extension open its app, so App Review could question it. If it does, drop
  that link. The never-opened screen then says "Open SundayBest from your
  Home Screen once", with the sermon saved and waiting.
- **Stage 2 is a security project.** It touches `src/core/security/**`,
  `src/core/api/**` and the app config, so it needs plan mode and the
  `security-reviewer`. To settle there:
  - App Attest is per bundle ID, so the server has to accept the extension, or
    the extension has to attest itself; check Apple's docs.
  - The refresh token rotates. The app and the sheet refreshing at once would
    knock each other out, so they need coordinating across the two programs.
  - Its requests must be safe to repeat (idempotent).
- **Memory.** iOS gives share extensions very little memory, so the sheet stays
  light.
- **Privacy is unchanged.** The link stays on the phone until Create plan.
  Nothing is tracked.

## The human's part (to add to `docs/SETUP_CHECKLIST.md` when it's started)

- Development builds on the iPhone through EAS (ADR 0036): the
  `development-device` profile, and the phone registered.
- In the Apple Developer account:
  - the extension's bundle ID for each variant;
  - an App Group;
  - for stage 2, a shared keychain access group;
  - signing for all of them.
- **Font licences.** Check that Canela's, Tiempos's and Söhne's app licences
  cover a share extension inside the same app. Some count each program inside
  an app.
