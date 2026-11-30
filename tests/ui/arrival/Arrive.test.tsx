import { render, screen } from "@tests/helpers/render";
import type { ReactElement } from "react";
import { View } from "react-native";

import { Arrive } from "@/ui/arrival/Arrive";
import { ArrivalContext, type ArrivalState } from "@/ui/arrival/arrival";
import { motion } from "@/theme";

const { fromY } = motion.arrival;

async function arrive(from: "above" | "below", state?: ArrivalState) {
  const piece = (
    <Arrive testID="piece" from={from} order={0}>
      <View />
    </Arrive>
  );
  await render(
    state ? <ArrivalContext.Provider value={state}>{piece}</ArrivalContext.Provider> : piece,
  );
}

describe("Arrive", () => {
  it("simply shows, away from a launch", async () => {
    await arrive("above");

    expect(screen.getByTestId("piece")).toHaveStyle({ opacity: 1, transform: [{ translateY: 0 }] });
  });

  it("waits hidden, just above its place, while the launch still covers the page", async () => {
    await arrive("above", "waiting");

    expect(screen.getByTestId("piece")).toHaveStyle({
      opacity: 0,
      transform: [{ translateY: -fromY }],
    });
  });

  it("waits just below its place when it's to rise into it", async () => {
    await arrive("below", "waiting");

    expect(screen.getByTestId("piece")).toHaveStyle({ transform: [{ translateY: fromY }] });
  });

  it("doesn't animate if it arrives after the launch has already revealed the page", async () => {
    await arrive("below", "arriving");

    expect(screen.getByTestId("piece")).toHaveStyle({ opacity: 1, transform: [{ translateY: 0 }] });
  });

  it("says when it has settled into place, once the launch has lifted", async () => {
    const onSettled = jest.fn();
    const piece = (state: ArrivalState): ReactElement => (
      <ArrivalContext.Provider value={state}>
        <Arrive testID="piece" from="below" order={1} onSettled={onSettled}>
          <View />
        </Arrive>
      </ArrivalContext.Provider>
    );
    const view = await render(piece("waiting"));
    expect(onSettled).not.toHaveBeenCalled();
    await view.rerender(piece("arriving"));
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("shows at once when the page settles without ever arriving (nothing to play)", async () => {
    const piece = (state: ArrivalState): ReactElement => (
      <ArrivalContext.Provider value={state}>
        <Arrive testID="piece" from="above" order={0}>
          <View />
        </Arrive>
      </ArrivalContext.Provider>
    );
    const view = await render(piece("waiting"));

    await view.rerender(piece("settled"));

    expect(screen.getByTestId("piece")).toHaveStyle({ opacity: 1, transform: [{ translateY: 0 }] });
  });
});
