# src/hooks — shared hooks

Hooks used by more than one feature. A hook used by exactly one feature belongs
in that feature's `hooks/` folder.

## Rules

- One hook per file, `use-thing.ts` exporting `useThing`.
- Its test mirrors the path under `tests/hooks/`.

## Never goes here

- Hooks that reach for the network, the keychain, or any other side effect. Wrap
  the side effect in `@/core` and have the hook consume that.
- Anything feature-specific.

## May import

`@/hooks`, `@/utils`, `@/theme`, `@/types`. Never `@/features`, `@/core`, or
`@/app`.

## Held headings

- `usePinAnchors(lines)` — one section's heading and the lines that join it, for Day complete and the detail pages.
- `usePinSections()` — every section of a page, each heading held in turn as the page scrolls (Progress's lists, The Word's book page). Each section must report its layout from right inside the measured container.
