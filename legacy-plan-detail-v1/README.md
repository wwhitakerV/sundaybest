# legacy-plan-detail-v1 — deprecated

**Delete this folder when you're ready.** Nothing in the app imports from it.

Plan Detail's first stage list (ADR 0051): the day's stages as an order of
service. Each one is a tracked-capitals label with its dots leading across
to its mark, over one Canela line, with no box around it. The stage you're on
has its label on the SundayBest red paint, bleeding in from the screen's left
edge (`PaintedStageLabel`). The day's black Continue button sat under its
title (`DayShown`).

Plan Detail v2 replaced it on 2026-11-21: each stage in a rounded, bordered
card with a chevron, the paint hidden, and no Continue button. A first-time
reader said the old rows didn't look tappable.

The folder mirrors the original paths under `src/features/plans/`. To bring
v1 back, move these files back over their v2 versions.

None of it builds or runs as it stands: `tsconfig.json`, ESLint and Prettier
ignore this folder, and Jest and knip never look in it.
