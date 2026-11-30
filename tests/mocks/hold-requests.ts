import { delay, http } from "msw";

import { server } from "./server";

/**
 * Every request to the API waits, unanswered, for the rest of the test — for
 * a page's shape while its data is on its way. RNTL 14's `render` settles
 * React's work before it returns, so a server that answers at once would have
 * the page drawn before a test could see it pending.
 */
export function holdRequests() {
  server.use(
    http.all("*", async () => {
      await delay("infinite");
    }),
  );
}
