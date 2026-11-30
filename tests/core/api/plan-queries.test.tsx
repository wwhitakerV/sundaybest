import { renderHook, waitFor } from "@tests/helpers/render";

import { usePlanDetailsQueries } from "@/core/api/plan-queries";
import { aPlan } from "@tests/factories/api-plans";
import { holdRequests } from "@tests/mocks/hold-requests";
import { servePlans } from "@tests/mocks/plans-api";

const FIRST = aPlan({ seed: 21 });
const SECOND = aPlan({ seed: 22 });

describe("usePlanDetailsQueries", () => {
  it("gives each plan's details in the order asked", async () => {
    servePlans([FIRST, SECOND]);
    const { result } = await renderHook(() => usePlanDetailsQueries([SECOND.id, FIRST.id]));

    await waitFor(() => expect(result.current.pending).toBe(false), { timeout: 10000 });
    expect(result.current.plans.map((plan) => plan.id)).toEqual([SECOND.id, FIRST.id]);
  });

  it("is pending until every plan has arrived", async () => {
    holdRequests();
    const { result } = await renderHook(() => usePlanDetailsQueries([FIRST.id, SECOND.id]));

    expect(result.current.pending).toBe(true);
    expect(result.current.plans).toEqual([]);
  });

  it("says when a plan couldn't be loaded, rather than leaving it out", async () => {
    servePlans([FIRST]);
    const { result } = await renderHook(() => usePlanDetailsQueries([FIRST.id, SECOND.id]));

    await waitFor(() => expect(result.current.error).not.toBeNull(), { timeout: 10000 });
  });

  it("asks for nothing, and waits on nothing, with no plans", async () => {
    const { result } = await renderHook(() => usePlanDetailsQueries([]));

    expect(result.current).toEqual({ plans: [], pending: false, error: null });
  });
});
