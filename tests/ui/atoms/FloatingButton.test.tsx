import { render, screen, fireEvent } from "@tests/helpers/render";
import { BookOpen } from "lucide-react-native";

import { lightTheme } from "@/theme/tokens";
import { FLOATING_NAV_BAR } from "@/ui/organisms/floatingNavBar";
import { FloatingButton } from "@/ui/atoms/FloatingButton";

describe("FloatingButton", () => {
  it("is a white capsule as tall as a floating bar, named by its label", async () => {
    await render(<FloatingButton testID="a-button" label="Continue" onPress={() => undefined} />);

    const button = screen.getByTestId("a-button");
    expect(button).toHaveStyle({
      height: FLOATING_NAV_BAR.capsuleHeight,
      borderRadius: FLOATING_NAV_BAR.capsuleRadius,
      backgroundColor: lightTheme.colors.background,
    });
    expect(button).toHaveAccessibleName("Continue");
  });

  it("edges a screen's own call to action more heavily than a bar", async () => {
    await render(<FloatingButton testID="a-button" label="Continue" onPress={() => undefined} />);

    expect(screen.getByTestId("a-button")).toHaveStyle({
      borderColor: lightTheme.colors.borderStrong,
    });
  });

  it("edges a quieter one as lightly as the bar itself", async () => {
    await render(
      <FloatingButton testID="a-button" label="View results" quiet onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-button")).toHaveStyle({ borderColor: lightTheme.colors.hairline });
  });

  it("fills black, its label white, as a screen's primary action", async () => {
    await render(
      <FloatingButton testID="a-button" label="Begin exam" primary onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-button")).toHaveStyle({
      backgroundColor: lightTheme.colors.controlPrimary,
      borderColor: lightTheme.colors.controlPrimary,
    });
    expect(screen.getByText("Begin exam")).toHaveStyle({
      color: lightTheme.colors.onControlPrimary,
    });
  });

  it("can lead with an icon", async () => {
    await render(
      <FloatingButton
        testID="a-button"
        label="Continue"
        icon={BookOpen}
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-button-icon")).toBeOnTheScreen();
  });

  it("does what it's for when pressed", async () => {
    const onPress = jest.fn();
    await render(<FloatingButton testID="a-button" label="Continue" onPress={onPress} />);

    await fireEvent.press(screen.getByTestId("a-button"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("can't be pressed, and says so, when there's nowhere to go", async () => {
    const onPress = jest.fn();
    await render(
      <FloatingButton testID="a-button" label="Previous" quiet disabled onPress={onPress} />,
    );

    await fireEvent.press(screen.getByTestId("a-button"));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByTestId("a-button")).toBeDisabled();
  });

  it("steps back in a solid grey, so what's behind it never shows through", async () => {
    await render(
      <FloatingButton testID="a-button" label="Next" primary disabled onPress={() => undefined} />,
    );

    const button = screen.getByTestId("a-button");
    expect(button).toHaveStyle({
      backgroundColor: lightTheme.colors.controlFloatingOff,
      borderColor: lightTheme.colors.controlFloatingOff,
    });
    expect(button).not.toHaveStyle({ opacity: 0.4 });
  });

  it("greys the words of a white one with nowhere to go", async () => {
    await render(
      <FloatingButton
        testID="a-button"
        label="Previous"
        quiet
        disabled
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-button")).not.toHaveStyle({ opacity: 0.4 });
    expect(screen.getByText("Previous")).toHaveStyle({
      color: lightTheme.colors.controlFloatingOff,
    });
  });

  it("waits, opaque and grey, for a way on that isn't open yet", async () => {
    await render(
      <FloatingButton testID="a-button" label="Day 3 tomorrow" waiting onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-button")).toHaveStyle({
      backgroundColor: lightTheme.colors.waitingFill,
    });
    expect(screen.getByText("Day 3 tomorrow")).toHaveStyle({ color: lightTheme.colors.waitingInk });
  });
});
