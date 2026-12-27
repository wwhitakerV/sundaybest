# legacy-dev-menu — deprecated

**Delete this folder when you're ready.** Nothing in the app imports from it.

The development menu, archived before launch (2026-12-26, ADR 0035): the
action sheet opened by tapping Home's SUNDAYBEST wordmark in a development
build, every item on it, and the code only those items used:

- **The menu** — `src/core/dev-menu/dev-menu.ts` (`addDevMenuItem`,
  `showDevActions`, `hasDevMenu`, `reloadApp`) and Home's tappable wordmark
  (`src/features/home/components/HomeWordmark.tsx`).
- **Home's states** — "Home: Real data", loading, couldn't load, no plans yet
  and the rest, with made-up plans, and "Home: Replay the welcome"
  (`use-home-dev-menu.ts`, `use-home-preview.ts`, `logic/home-preview.ts`,
  `get-api-sample-plan.ts`; the `homePreviews` flag was removed).
- **The game card / live preview switch** — `use-game-mode.ts`, the live
  preview (`DailyRise.tsx`, `entities/rise/ui/use-rise-autoplay.ts`,
  `entities/rise/logic/rise-demo-preview.ts`), and the originals of
  `use-daily-rise.ts` and `DailyGame.tsx` from before the switch came out.
- **The generator's mock runs** — `use-generator-dev-menu.ts`, `data/mock-run.ts`.
- **"Start over as a new reader"** — `start-over.ts`, `storage/device-wipe.ts`,
  `notifications/cancel-all-local-reminders.ts`.
- **Progress's sculpture gallery** — the `/sculpture-gallery` route, its screen,
  hooks, `GalleryControls` and `GalleryContactSheet`. Its sample plans
  (`src/features/progress/logic/sculpture-gallery.ts`) stay in the app: a
  drawing test uses them.

Their tests moved here too, mirroring where they were (`tests/…`), including
Home's state-preview tests cut from `HomeScreen.test.tsx`.

None of it builds or runs as it stands: `tsconfig.json`, ESLint and Prettier
ignore this folder, and Jest and knip never look in it. The files marked
"Cut from" in their first lines were lifted out of files still in the app.

To restore it, move the files back to their paths, put the cut pieces back
where their notes say, return the `homePreviews` flag, and wire the menu up again
(`registerStartOver` in `AppProviders`, `useHomeDevMenu` and
`useSculptureGalleryMenu` on Home, `useGeneratorDevMenu` in `GenerationBarHost`,
`HomeWordmark` on Home, `useGameMode` in `use-daily-rise.ts`, the mock run in
`use-generation-bar.ts`).

To delete it, remove this folder and its entries in `tsconfig.json`'s
`exclude`, ESLint's `globalIgnores` (`eslint.config.js`) and `.prettierignore`.
