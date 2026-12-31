import { Text } from "react-native";
import { render, screen } from "@tests/helpers/render";

import { HeaderEntranceScope } from "@/ui/header-entrance/HeaderEntranceScope";
import {
  HeaderArrivalContext,
  useHeaderEntrance,
  type HeaderArrival,
} from "@/ui/header-entrance/header-entrance";

function Entrance() {
  const { arrivals, animate, waiting } = useHeaderEntrance();
  return (
    <Text testID="entrance">{`${arrivals} ${animate ? "animate" : "still"}${waiting ? " waiting" : ""}`}</Text>
  );
}

function scopeUnder(arrival: HeaderArrival, arrivedOnMount = false) {
  return (
    <HeaderArrivalContext.Provider value={arrival}>
      <HeaderEntranceScope routeKey="home-index" arrivedOnMount={arrivedOnMount}>
        <Entrance />
      </HeaderEntranceScope>
    </HeaderArrivalContext.Provider>
  );
}

describe("HeaderEntranceScope", () => {
  it("lets its header buttons animate in until told otherwise", async () => {
    await render(scopeUnder({ routeKey: undefined, count: 0, animate: false }));

    expect(screen.getByTestId("entrance")).toHaveTextContent("0 animate");
  });

  it("brings its header buttons in afresh, animated, when its screen is arrived at that way", async () => {
    await render(scopeUnder({ routeKey: "home-index", count: 3, animate: true }));

    expect(screen.getByTestId("entrance")).toHaveTextContent("1 animate");
  });

  it("brings them in afresh and still when its screen is switched to from another tab root", async () => {
    await render(scopeUnder({ routeKey: "home-index", count: 3, animate: false }));

    expect(screen.getByTestId("entrance")).toHaveTextContent("1 still");
  });

  it("holds its header still while other screens are arrived at", async () => {
    const view = await render(scopeUnder({ routeKey: "home-index", count: 3, animate: false }));

    await view.rerender(scopeUnder({ routeKey: "plan", count: 4, animate: true }));

    expect(screen.getByTestId("entrance")).toHaveTextContent("1 still");
  });

  describe("a screen opened on top, its buttons coming in as it appears", () => {
    const before: HeaderArrival = { routeKey: "plans-index", count: 2, animate: true };

    it("never brings them in again when its arrival is told late", async () => {
      const view = await render(scopeUnder(before, true));

      await view.rerender(scopeUnder({ routeKey: "home-index", count: 3, animate: true }, true));

      expect(screen.getByTestId("entrance")).toHaveTextContent("0 animate");
    });

    it("still holds them still when its arrival says so", async () => {
      const view = await render(scopeUnder(before, true));

      await view.rerender(scopeUnder({ routeKey: "home-index", count: 3, animate: false }, true));

      expect(screen.getByTestId("entrance")).toHaveTextContent("1 still");
    });

    it("brings them in again when it's arrived at again later", async () => {
      const view = await render(scopeUnder(before, true));
      await view.rerender(scopeUnder({ routeKey: "home-index", count: 3, animate: true }, true));
      await view.rerender(scopeUnder({ routeKey: "plans-index", count: 4, animate: true }, true));

      await view.rerender(scopeUnder({ routeKey: "home-index", count: 5, animate: true }, true));

      expect(screen.getByTestId("entrance")).toHaveTextContent("1 animate");
    });
  });

  describe("a page that slides up", () => {
    const slideUp = (up: boolean) => (
      <HeaderArrivalContext.Provider value={{ routeKey: undefined, count: 0, animate: false }}>
        <HeaderEntranceScope routeKey="new-plan" arrivedOnMount slidesUp up={up}>
          <Entrance />
        </HeaderEntranceScope>
      </HeaderArrivalContext.Provider>
    );

    it("keeps its header buttons waiting, out of sight, while it's still coming up", async () => {
      await render(slideUp(false));

      expect(screen.getByTestId("entrance")).toHaveTextContent("0 animate waiting");
    });

    it("brings them in once it's up, so their entrance is seen", async () => {
      const view = await render(slideUp(false));

      await view.rerender(slideUp(true));

      expect(screen.getByTestId("entrance")).toHaveTextContent("0 animate");
      expect(screen.getByTestId("entrance")).not.toHaveTextContent("waiting");
    });
  });
});
