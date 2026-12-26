/**
 * The New Plan flow's two steps, in order: one screen whose body steps
 * through these while the header stays put. `key` is the testID prefix of each
 * step's header buttons and body. Finding has no action of its own: tapping a
 * sermon is the way on.
 */
export const NEW_PLAN_STEPS = [
  {
    key: "find-sermon",
    counter: "1 of 2",
    leading: "close",
  },
  {
    key: "link-preview",
    counter: "2 of 2",
    leading: "back",
  },
] as const;
