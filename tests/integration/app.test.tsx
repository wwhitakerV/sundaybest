import { renderApp, screen } from "@tests/helpers/render";

// These check the pages under the launch intro, so the intro steps aside at once,
// as it does with Reduce Motion on (under Jest no frames are drawn to play it).
jest.mock("@/core/accessibility/use-reduce-motion", () => ({
  useReduceMotion: () => true,
  useReduceMotionSetting: () => true,
}));

/** Mounting the whole route tree takes seconds — more under coverage, or a full parallel run. */
const FULL_APP_MOUNT_MS = 20_000;

describe("app routes", () => {
  it(
    "opens on Home for a reader not yet onboarded: Home welcomes a newcomer itself",
    async () => {
      await renderApp();

      expect(
        await screen.findByTestId("home-tab-screen", undefined, { timeout: 10_000 }),
      ).toBeOnTheScreen();
    },
    FULL_APP_MOUNT_MS,
  );

  it(
    "moves on from / to Home as it mounts",
    async () => {
      // Kept as the result object: destructuring getPathname detaches it from
      // its `this` (@typescript-eslint/unbound-method).
      const view = await renderApp();

      expect(view.getPathname()).toBe("/home");
    },
    FULL_APP_MOUNT_MS,
  );
});
