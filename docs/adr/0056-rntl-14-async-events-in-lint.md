# ADR 0056 — Lint expects fireEvent awaited (React Native Testing Library 14)

- **Status:** Accepted
- **Date:** 2026-11-23

## Context

React Native Testing Library 14 adopted React 19's async rendering:
`render`, `renderHook`, `rerender`, `unmount`, `act` and `fireEvent` (with
`press`, `changeText` and `scroll`) all return promises, and its migration
guide says to await every one. The tests were migrated that way.

The test files' lint takes `eslint-plugin-testing-library`'s `flat/react`
preset, written for React Testing Library, where `fireEvent` is sync. Its
`no-await-sync-events` rule therefore fails every `await fireEvent…` — the
very call RNTL 14 requires.

## Decision

In `tests/**`, `testing-library/no-await-sync-events` is off, and
`testing-library/await-async-events` is on for `fireEvent` and
`userEvent`. The rule turned off is replaced by its opposite: an event
fired and not awaited fails lint, so an assertion can't run before React
has finished the update the event caused.

## Consequences

- Every `fireEvent` in a test is awaited, and its test is `async`.
- If the plugin ships a React Native preset that knows RNTL 14, switch to it
  and drop this override.
