import { fireEvent, render, screen } from "@tests/helpers/render";
import { Text, View } from "react-native";
import type * as ReactNative from "react-native";

import { planSculpture } from "@/entities/sculpture";
import { PlanFeature } from "@/features/progress/components/PlanFeature";

jest.mock("@/features/progress/components/PlanObject", () => {
  const { View: Stand } = jest.requireActual<typeof ReactNative>("react-native");
  return {
    PlanObject: (props: { lit: number; opened?: number }) => (
      <Stand testID="plan-object" accessibilityHint={`${props.lit}:${props.opened ?? 0}`} />
    ),
  };
});

// A finished plan's planet, at rest: whole lit, broken open.
const { now: _now, ...AT_REST } = planSculpture({
  planId: "plan-1",
  createdAt: "2026-11-01T00:00:00.000Z",
  lengthDays: 1,
  days: [],
  completed: true,
});
const PLANET = { ...AT_REST, plays: false, growKey: 0, waiting: false };

async function show(planet: typeof PLANET | null) {
  await render(
    <PlanFeature
      title="The Weight of Waiting Well"
      church="GRACE CHURCH"
      planet={planet}
      foot={
        <View testID="feature-foot">
          <Text>foot</Text>
        </View>
      }
    />,
  );
  await fireEvent(screen.getByTestId("progress-plan-feature-room"), "layout", {
    nativeEvent: { layout: { width: 360, height: 400 } },
  });
}

describe("PlanFeature", () => {
  it("draws the plan's own planet in the room the page leaves", async () => {
    await show(PLANET);
    expect(screen.getByTestId("plan-object")).toHaveProp("accessibilityHint", "1:1");
  });

  it("draws no planet until the plan's is known", async () => {
    await show(null);
    expect(screen.queryByTestId("plan-object")).toBeNull();
  });

  it("sets what it's given at its foot, under the planet", async () => {
    await show(PLANET);
    expect(screen.getByTestId("feature-foot")).toBeOnTheScreen();
  });

  it("sets how far in opposite the church, on its line", async () => {
    await render(
      <PlanFeature
        title="The Weight of Waiting Well"
        church="GRACE CHURCH"
        facts="3 OF 7 DAYS"
        planet={PLANET}
        foot={null}
      />,
    );

    expect(screen.getByTestId("progress-plan-feature-byline")).toHaveTextContent(
      "GRACE CHURCH3 OF 7 DAYS",
    );
  });

  it("still says how far in when the sermon names no church", async () => {
    await render(
      <PlanFeature
        title="The Weight of Waiting Well"
        church={null}
        facts="FINISHED"
        planet={PLANET}
        foot={null}
      />,
    );

    expect(screen.getByTestId("progress-plan-feature-byline")).toHaveTextContent("FINISHED");
  });
});
