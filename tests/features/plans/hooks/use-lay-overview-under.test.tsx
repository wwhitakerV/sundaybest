import { renderHook } from "@testing-library/react-native";
import { useNavigation } from "expo-router";
import type * as ExpoRouter from "expo-router";

import { useLayOverviewUnder } from "@/features/plans/hooks/use-lay-overview-under";

jest.mock("expo-router", () => ({
  ...jest.requireActual<typeof ExpoRouter>("expo-router"),
  useNavigation: jest.fn(),
}));

type Listener = (event: { data?: { closing?: boolean } | undefined }) => void;

/** A stack's whole state, as the router hands it over. */
const stack = (key: string, names: string[], routes: object[], extra: object = {}) => ({
  key,
  stale: false as const,
  type: "stack",
  routeKeySeq: routes.length,
  routeNames: names,
  index: routes.length - 1,
  routes,
  ...extra,
});

const PLANS = stack("plans-stack", ["index", "[planId]/index"], [{ key: "i", name: "index" }]);
const SEARCH = stack("search-stack", ["index", "[planId]"], [{ key: "s", name: "index" }]);
const ROOT = stack(
  "root",
  ["(tabs)", "plan-search", "study"],
  [
    {
      key: "tabs",
      name: "(tabs)",
      state: stack(
        "tabs",
        ["home", "plans"],
        [
          { key: "h", name: "home" },
          { key: "p", name: "plans", state: PLANS },
        ],
      ),
    },
    { key: "ps", name: "plan-search", state: SEARCH },
    { key: "st", name: "study" },
  ],
);

/** The study's own route in the app's top stack: what says it's been presented. */
function aStudyRoute() {
  const listeners = new Set<Listener>();
  return {
    getState: () => ROOT,
    addListener: (_type: string, listener: Listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    emit: (closing: boolean) =>
      [...listeners].forEach((listener) => listener({ data: { closing } })),
  };
}

let study = aStudyRoute();
let page = aStudyRoute();
const dispatch = jest.fn();

beforeEach(() => {
  study = aStudyRoute();
  // Plan complete's own page: the first in the study's sheet, told as the sheet's up too.
  page = aStudyRoute();
  dispatch.mockClear();
  jest.mocked(useNavigation).mockReturnValue({
    getParent: () => study,
    addListener: page.addListener,
    dispatch,
  });
});

describe("useLayOverviewUnder", () => {
  it("lays nothing while Plan complete is still rising", async () => {
    await renderHook(() => useLayOverviewUnder("plan-1", "plans"));
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("lays the plan's overview in Plans' stack, unanimated, once Plan complete is up", async () => {
    await renderHook(() => useLayOverviewUnder("plan-1", "plans"));
    study.emit(false);

    const laid: unknown = expect.objectContaining({
      type: "RESET",
      target: "plans-stack",
      payload: expect.objectContaining({
        key: "plans-stack",
        index: 1,
        routes: [
          { key: "i", name: "index" },
          { name: "[planId]/index", params: { planId: "plan-1", finish: "1" } },
        ],
      }) as unknown,
    });
    expect(dispatch).toHaveBeenCalledWith(laid);
  });

  it("lays it in the search's own stack when reopened from Plans' search", async () => {
    await renderHook(() => useLayOverviewUnder("plan-1", "plan-search"));
    study.emit(false);

    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ target: "search-stack" }));
  });

  it("lays it as soon as Plan complete's own page is told it's up, if that's first", async () => {
    await renderHook(() => useLayOverviewUnder("plan-1", "plans"));
    page.emit(false);
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ target: "plans-stack" }));
  });

  it("lays it only once", async () => {
    await renderHook(() => useLayOverviewUnder("plan-1", "plans"));
    page.emit(false);
    study.emit(false);
    study.emit(false);
    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  it("lays nothing if the overview is already there under it", async () => {
    const laid = stack(
      "plans-stack",
      ["index", "[planId]/index"],
      [
        { key: "i", name: "index" },
        { key: "o", name: "[planId]/index", params: { planId: "plan-1", finish: "1" } },
      ],
    );
    const tabs = ROOT.routes[0] as { state: { routes: { state?: object | undefined }[] } };
    const before = tabs.state.routes[1]?.state;
    if (tabs.state.routes[1]) tabs.state.routes[1].state = laid;
    await renderHook(() => useLayOverviewUnder("plan-1", "plans"));
    study.emit(false);
    if (tabs.state.routes[1]) tabs.state.routes[1].state = before;

    expect(dispatch).not.toHaveBeenCalled();
  });

  it("lays nothing as Plan complete closes", async () => {
    await renderHook(() => useLayOverviewUnder("plan-1", "plans"));
    study.emit(true);
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("lays nothing for a plan finished in its study", async () => {
    await renderHook(() => useLayOverviewUnder("plan-1", null));
    study.emit(false);
    expect(dispatch).not.toHaveBeenCalled();
  });
});
