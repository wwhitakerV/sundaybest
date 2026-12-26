# ADR 0060 — Plans only from Christian sermons

- **Status:** Accepted
- **Date:** 2026-12-14
- **Deciders:** @wwhitakerv

## Context

SundayBest turns Christian sermons into Bible studies. ADR 0022 already stops
a video that barely names or reads Scripture, before any model call. But a
video that quotes the Bible enough still gets through: a lecture about the
Bible, a debate, a talk arguing against Christianity, or another religion's
teaching that cites it. Each one costs a whole plan's model calls, and it
turns the app into something it isn't.

We also wanted people who keep trying it to be told, and then stopped. There
are no accounts (each install is an anonymous user made through App Attest),
so whatever is done is done to a device.

## Decision

**Where the line is.** Christian preaching or teaching passes: a sermon,
message, Bible teaching or devotional from a church or teacher who confesses
Jesus as Lord and Saviour, of any tradition. Refused: another religion's
teaching (even one quoting the Bible), teaching against Christianity or
mocking it, a debate or critique of the faith, a purely academic lecture, and
anything that isn't preaching at all. Jehovah's Witness and Latter-day Saint
teaching is let through for now; that is the product owner's call and may
change.

**The faith check.** After the Scripture check passes, and before any plan
call, the worker asks one small model call (`src/generation/faith/`, low
reasoning, about 2,000 tokens) whether the video is Christian preaching. It
reads the video's title, its channel, and about 2,500 words of the transcript:
its opening, middle and end. It answers `christian`, `notChristian` or
`unsure`. Only a clear `notChristian` refuses. `unsure`, a failed call or a
timeout lets the build go on, and the Scripture check still applies. The
verdict is kept on the sermon with its version (`sermon_sources.faith_verdict`,
`faith_version`), so the next plan from it asks nothing. A plan copied from a
finished one (ADR 0021) is checked too, from the transcript its first build
kept, since that build may predate the check; a sermon already judged costs
nothing.

A refusal uses the existing `unsupportedSource` code, so the app already
shows it with "Choose another sermon": "SundayBest makes Bible studies from
Christian sermons. This video doesn't look like one, so we can't build a plan
from it."

**Strikes.** A refused build records why (`plan_generations.refused_for`,
`refused_at`). A strike is a different video refused for this device in the
last seven days, dated by its first refusal there, so trying one video again
(a retry or a new build) never adds a strike or moves one later. Every
`notChristian` refusal counts. A `noScripture` refusal (ADR 0022) counts only
when the video names no Bible chapter at all; a thin sermon that just misses
the bar is never held against anyone.

- **From the second strike,** the refusal adds: "Trying more videos that
  aren't Christian sermons will pause plan-making on this device."
- **At five,** plan-making pauses. Each build fails at its very start, before
  any transcript or model cost, with a new code, `paused`: "Plan-making is
  paused on this device because several videos tried this week weren't
  Christian sermons. You can make plans again in N days." The app offers only
  Dismiss. The window rolls, so there's no extra state: the pause lifts when
  the oldest of the five strikes is a week old.

**Search stays clean.** Sermon search and New Plan's popular sermons (ADR 0061) never offer a sermon judged `notChristian`.

## Alternatives

- **Failing closed when the check can't run.** Rejected: a content judgement
  shouldn't turn real sermons away because OpenAI had a bad minute, and the
  Scripture check still stands.
- **Checking the title and channel at paste time.** Left out for now: the
  worker's check is already before any plan cost, and a title alone misjudges
  too often.
- **A permanent ban.** Rejected: a rolling week is enough to stop misuse and
  forgives a mistake.

## Consequences

### Good

- Non-Christian content is stopped before it costs a plan, with a reason.
- Repeated misuse is warned about, then paused, on the device doing it.
- One faith call per sermon, ever, across every reader.

### Bad

- **Builds queued at once can all pass the pause check** before any of them
  is refused. The number of builds a device can have running bounds the
  damage, so it isn't locked against.
- **Deleting and reinstalling the app starts fresh.** A new install gets a new
  App Attest key, so it's a new user with no strikes. Apple's DeviceCheck can
  mark a device in a way that survives reinstalling, without identifying the
  person. It needs a DeviceCheck key from the Apple developer account
  (`docs/SETUP_CHECKLIST.md`), and is the follow-up.
- **The server now keeps refusal counts per device:** why and when each build
  was refused. No content from the video is kept for this.
- **The model can be wrong.** It's told to answer `unsure` when in doubt, and
  `unsure` never refuses; a wrong `notChristian` is fixed by bumping
  `FAITH_VERSION` once the prompt is corrected.
