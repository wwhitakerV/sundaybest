import { fireEvent, render, screen } from "@tests/helpers/render";
import { lucideIcons } from "@tests/helpers/host-elements";
import { Heart } from "lucide-react-native";

import { RoundIconButton } from "@/ui/atoms/RoundIconButton";
import { lightTheme } from "@/theme/tokens";

const renderButton = async (props: Partial<Parameters<typeof RoundIconButton>[0]> = {}) => {
  const onPress = jest.fn();
  await render(
    <RoundIconButton
      testID="a-button"
      icon={Heart}
      accessibilityLabel="Like"
      onPress={onPress}
      {...props}
    />,
  );
  return { onPress };
};

describe("RoundIconButton", () => {
  it("is a button, named for what it does", async () => {
    await renderButton();

    expect(screen.getByRole("button", { name: "Like" })).toBeOnTheScreen();
  });

  it("is the app's round icon button on the page: white, with the page's edge", async () => {
    await renderButton();

    expect(screen.getByTestId("a-button")).toHaveStyle({
      backgroundColor: lightTheme.colors.background,
      borderColor: lightTheme.colors.containerBorder,
      borderWidth: 1,
    });
  });

  it("does what it's given when pressed", async () => {
    const { onPress } = await renderButton();

    await fireEvent.press(screen.getByTestId("a-button"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("says it's off until it's on", async () => {
    await renderButton();

    expect(screen.getByTestId("a-button")).not.toBeSelected();
  });

  it("when on, says so, and fills its icon in the colour it's given", async () => {
    await renderButton({ on: true, onColor: lightTheme.colors.accent });

    expect(screen.getByTestId("a-button")).toBeSelected();
    // Lucide's icons take no testID through to what they draw: the icon itself says how it's drawn.
    expect(lucideIcons("heart")[0]?.props).toMatchObject({
      fill: lightTheme.colors.accent,
      stroke: lightTheme.colors.accent,
    });
  });
});
