import { render, screen, fireEvent } from "@tests/helpers/render";
import { X } from "lucide-react-native";

import { HeaderIconButton } from "@/ui/atoms/HeaderIconButton";
import { HeaderEntranceContext } from "@/ui/header-entrance/header-entrance";
import { hasHeaderEntrance } from "@tests/helpers/header-entrance";

describe("HeaderIconButton", () => {
  it("forwards testID to the outermost pressable", async () => {
    await render(
      <HeaderIconButton
        testID="a-header-icon-button"
        icon={X}
        accessibilityLabel="Close"
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-header-icon-button")).toBeVisible();
  });

  it("calls onPress when pressed", async () => {
    const onPress = jest.fn();
    await render(
      <HeaderIconButton
        testID="a-header-icon-button"
        icon={X}
        accessibilityLabel="Close"
        onPress={onPress}
      />,
    );

    await fireEvent.press(screen.getByTestId("a-header-icon-button"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("has an accessibility role of button with the given label", async () => {
    await render(
      <HeaderIconButton
        testID="a-header-icon-button"
        icon={X}
        accessibilityLabel="Close"
        onPress={() => undefined}
      />,
    );

    expect(screen.getByRole("button", { name: "Close" })).toBeVisible();
  });

  it("is a 49x49 circle", async () => {
    await render(
      <HeaderIconButton
        testID="a-header-icon-button"
        icon={X}
        accessibilityLabel="Close"
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-header-icon-button")).toHaveStyle({
      width: 49,
      height: 49,
      borderRadius: 25,
    });
  });

  it("applies a hairline border and white background", async () => {
    await render(
      <HeaderIconButton
        testID="a-header-icon-button"
        icon={X}
        accessibilityLabel="Close"
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-header-icon-button")).toHaveStyle({
      backgroundColor: "#FFFFFF",
      borderColor: "rgba(0, 0, 0, 0.06)",
      borderWidth: 1,
    });
  });

  it("arrives with its entrance by default", async () => {
    await render(
      <HeaderIconButton
        testID="a-header-icon-button"
        icon={X}
        accessibilityLabel="Close"
        onPress={() => undefined}
      />,
    );

    expect(hasHeaderEntrance("a-header-icon-button")).toBe(true);
  });

  it("is just there, no entrance, when its screen says to hold still", async () => {
    await render(
      <HeaderEntranceContext.Provider value={{ arrivals: 1, animate: false }}>
        <HeaderIconButton
          testID="a-header-icon-button"
          icon={X}
          accessibilityLabel="Close"
          onPress={() => undefined}
        />
      </HeaderEntranceContext.Provider>,
    );

    expect(hasHeaderEntrance("a-header-icon-button")).toBe(false);
  });

  it("waits out of sight while its page is still sliding up, then comes in", async () => {
    const button = (waiting: boolean) => (
      <HeaderEntranceContext.Provider value={{ arrivals: 0, animate: true, waiting }}>
        <HeaderIconButton
          testID="a-header-icon-button"
          icon={X}
          accessibilityLabel="Close"
          onPress={() => undefined}
        />
      </HeaderEntranceContext.Provider>
    );
    const view = await render(button(true));
    expect(screen.getByTestId("a-header-icon-button-entrance")).toHaveStyle({ opacity: 0 });
    expect(hasHeaderEntrance("a-header-icon-button")).toBe(false);

    await view.rerender(button(false));

    expect(hasHeaderEntrance("a-header-icon-button")).toBe(true);
  });

  it("comes in afresh each time its screen is arrived at", async () => {
    const button = (arrivals: number) => (
      <HeaderEntranceContext.Provider value={{ arrivals, animate: true }}>
        <HeaderIconButton
          testID="a-header-icon-button"
          icon={X}
          accessibilityLabel="Close"
          onPress={() => undefined}
        />
      </HeaderEntranceContext.Provider>
    );
    const view = await render(button(1));
    const first = screen.getByTestId("a-header-icon-button");

    await view.rerender(button(2));

    expect(screen.getByTestId("a-header-icon-button")).not.toBe(first);
  });

  describe("over a colour of the content's own", () => {
    it("is dark with a light icon over a dark colour", async () => {
      await render(
        <HeaderIconButton
          testID="a-header-icon-button"
          icon={X}
          accessibilityLabel="Close"
          overlay="dark"
          onPress={() => undefined}
        />,
      );

      expect(screen.getByTestId("a-header-icon-button")).toHaveStyle({
        backgroundColor: "rgba(8, 9, 10, 0.5)",
        borderColor: "transparent",
      });
    });

    it("is light with a dark icon over a light colour", async () => {
      await render(
        <HeaderIconButton
          testID="a-header-icon-button"
          icon={X}
          accessibilityLabel="Close"
          overlay="light"
          onPress={() => undefined}
        />,
      );

      expect(screen.getByTestId("a-header-icon-button")).toHaveStyle({
        backgroundColor: "rgba(255, 255, 255, 0.85)",
      });
    });
  });

  describe("bare, over a colour that changes under it", () => {
    it("is just its icon: no fill and no edge round it", async () => {
      await render(
        <HeaderIconButton
          testID="a-header-icon-button"
          icon={X}
          accessibilityLabel="Close"
          bare
          onPress={() => undefined}
        />,
      );

      expect(screen.getByTestId("a-header-icon-button")).toHaveStyle({
        backgroundColor: "transparent",
        borderColor: "transparent",
      });
    });

    it("keeps its full tap area, though nothing's drawn round it", async () => {
      await render(
        <HeaderIconButton
          testID="a-header-icon-button"
          icon={X}
          accessibilityLabel="Close"
          bare
          onPress={() => undefined}
        />,
      );

      expect(screen.getByTestId("a-header-icon-button")).toHaveStyle({ width: 49, height: 49 });
    });
  });
});
