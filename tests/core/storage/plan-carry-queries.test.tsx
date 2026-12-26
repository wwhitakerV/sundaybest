import { act, renderHook, waitFor } from "@tests/helpers/render";

import { usePlanCarry } from "@/core/storage/plan-carry-queries";
import { carriedFrom, forgetPlanCarries, keepPlanCarry } from "@tests/mocks/plan-carries";

jest.mock("@/core/storage/plan-carries", () =>
  jest.requireActual<object>("@tests/mocks/plan-carries"),
);

/** The plan's carry, once the phone has been read. */
async function renderCarry() {
  const view = await renderHook(() => usePlanCarry("plan-1"));
  await waitFor(() => expect(view.result.current.ready).toBe(true));
  return view;
}

beforeEach(() => forgetPlanCarries());

describe("usePlanCarry", () => {
  it("has nothing picked until the reader picks", async () => {
    const { result } = await renderCarry();

    expect(result.current.picks).toEqual([]);
  });

  it("remembers what the reader picked before", async () => {
    await keepPlanCarry("user-1", "plan-1", ["Rest without earning it"], "now");

    const { result } = await renderCarry();

    expect(result.current.picks).toEqual(["Rest without earning it"]);
  });

  it("shows what's kept at once, and keeps it on the phone", async () => {
    const { result } = await renderCarry();

    await act(() => result.current.keep(["Bring it to Jesus first"]));

    await waitFor(() => expect(result.current.picks).toEqual(["Bring it to Jesus first"]));
    await waitFor(() => expect(carriedFrom("plan-1")).toEqual(["Bring it to Jesus first"]));
  });
});
