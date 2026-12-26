import { fireEvent, render, screen } from "@tests/helpers/render";
import { Dimensions } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import type * as ReactNative from "react-native";

import { planSculpture } from "@/entities/sculpture";
import { PlanetRoom } from "@/features/progress/components/PlanetRoom";
import { PAGE_INSET } from "@/ui/organisms/Screen";

jest.mock("@/features/progress/components/PlanObject", () => {
  const { View: Stand } = jest.requireActual<typeof ReactNative>("react-native");
  return {
    PlanObject: (props: Record<string, unknown>) => (
      <Stand testID="plan-object" accessibilityHint={JSON.stringify(props)} />
    ),
  };
});

const { now: _now, ...AT_REST } = planSculpture({
  planId: "plan-1",
  createdAt: "2026-11-01T00:00:00.000Z",
  lengthDays: 1,
  days: [],
  completed: false,
});
const PLANET = { ...AT_REST, plays: false, growKey: 0, waiting: false };

/** What the planet was drawn with. */
function drawn(): Record<string, unknown> {
  const hint: unknown = screen.getByTestId("plan-object").props.accessibilityHint;
  return JSON.parse(String(hint)) as Record<string, unknown>;
}

async function show(props: Partial<Parameters<typeof PlanetRoom>[0]> = {}) {
  await render(<PlanetRoom testID="room" planet={PLANET} {...props} />);
  await fireEvent(screen.getByTestId("room"), "layout", {
    nativeEvent: { layout: { width: 360, height: 2000 } },
  });
}

const still = (at: number) => ({ value: at, get: () => at }) as unknown as SharedValue<number>;

function pageWidth() {
  return Dimensions.get("window").width - PAGE_INSET * 2;
}

describe("PlanetRoom", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("draws the planet as wide as the page allows, by default", async () => {
    await show();
    expect(drawn().size).toBe(Math.floor(pageWidth() * 0.92));
  });

  it("draws a whole planet 6 larger where the page asks it to (Progress)", async () => {
    await show({ growUnbroken: true });
    expect(drawn().size).toBe(Math.floor(pageWidth() * 0.92) + 6);
  });

  it("sets a whole planet 6 lower where it's drawn larger", async () => {
    await show({ growUnbroken: true });
    expect(screen.getByTestId("room-drop")).toHaveStyle({ top: 6 });
  });

  it("keeps a planet broken open its own size, however the page asks", async () => {
    await show({ growUnbroken: true, planet: { ...PLANET, opened: 1 } });
    expect(drawn().size).toBe(Math.floor(pageWidth() * 0.92));
    expect(screen.getByTestId("room-drop")).toHaveStyle({ top: 0 });
  });

  it("settles to the share of the page's width it's given", async () => {
    await show({ most: 0.75 });
    expect(drawn().size).toBe(Math.floor(pageWidth() * 0.75));
  });

  it("keeps its turn going while it's in view", async () => {
    await show();
    expect(drawn().paused).toBeFalsy();
  });

  it("stops its turn while it's out of view", async () => {
    await show({ paused: true });
    expect(drawn().paused).toBe(true);
  });

  it("is drawn at one size all through a finish page's opening, however it settles", async () => {
    await show({ most: 0.75, intro: { rise: still(1), settle: still(1), risen: true } });
    expect(drawn().size).toBe(Math.floor(pageWidth() * 0.92));
  });

  it("is drawn at its place's own size when it rises straight into its place", async () => {
    const intro = { rise: still(0), settle: still(1), risen: false, inPlace: true };
    await show({ most: 0.75, intro });
    expect(drawn().size).toBe(Math.floor(pageWidth() * 0.75));
  });

  it("holds its change on a finish page until it has risen", async () => {
    await show({ intro: { rise: still(0), settle: still(0), risen: false } });
    expect(drawn().held).toBe(true);
  });

  it("plays its change once it has risen", async () => {
    await show({ intro: { rise: still(1), settle: still(0), risen: true } });
    expect(drawn().held).toBe(false);
  });

  it("quickens its turn and grows its change as a finish page's opening says", async () => {
    const finale = { grow: still(0), speed: still(150), burst: false };
    await show({ intro: { rise: still(1), settle: still(0), risen: true, finale } });
    expect(drawn().finale).toEqual({ grow: { value: 0 }, speed: { value: 150 }, burst: false });
  });
});
