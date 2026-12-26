import { Text } from "react-native";
import { render, screen, fireEvent, within } from "@tests/helpers/render";
import type { LucideIcon } from "lucide-react-native";

import { lightTheme } from "@/theme/tokens";

import { Button } from "@/ui/atoms/Button";

/** Stands in for an icon: draws a mark and forwards the testID it is handed. */
const Marker = (({ testID }: { testID?: string }) => (
  <Text testID={testID}>→</Text>
)) as unknown as LucideIcon;

describe("Button", () => {
  it("forwards testID to the outermost pressable", async () => {
    await render(<Button testID="a-button" label="Press me" onPress={() => undefined} />);

    expect(screen.getByTestId("a-button")).toBeVisible();
  });

  it("renders its label", async () => {
    await render(<Button testID="a-button" label="Get started" onPress={() => undefined} />);

    expect(screen.getByText("Get started")).toBeVisible();
  });

  it("calls onPress when pressed", async () => {
    const onPress = jest.fn();
    await render(<Button testID="a-button" label="Get started" onPress={onPress} />);

    await fireEvent.press(screen.getByTestId("a-button"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("does not call onPress when disabled", async () => {
    const onPress = jest.fn();
    await render(<Button testID="a-button" label="Get started" onPress={onPress} disabled />);

    await fireEvent.press(screen.getByTestId("a-button"));

    expect(onPress).not.toHaveBeenCalled();
  });

  it("applies the primary variant's filled background by default", async () => {
    await render(<Button testID="a-button" label="Get started" onPress={() => undefined} />);

    expect(screen.getByTestId("a-button")).toHaveStyle({ backgroundColor: "#08090A" });
  });

  it("applies the secondary variant with no background fill", async () => {
    await render(
      <Button
        testID="a-button"
        label="See a sample plan"
        onPress={() => undefined}
        variant="secondary"
      />,
    );

    expect(screen.getByTestId("a-button")).toHaveStyle({ backgroundColor: "transparent" });
  });

  it("has an accessibility role of button", async () => {
    await render(<Button testID="a-button" label="Get started" onPress={() => undefined} />);

    expect(screen.getByRole("button")).toBeVisible();
  });

  it("stretches to the full width of its container", async () => {
    await render(<Button testID="a-button" label="Get started" onPress={() => undefined} />);

    expect(screen.getByTestId("a-button")).toHaveStyle({ alignSelf: "stretch" });
  });

  it("draws its icon before the label, inside the button", async () => {
    await render(
      <Button testID="a-button" label="Share" icon={Marker} onPress={() => undefined} />,
    );

    expect(within(screen.getByTestId("a-button")).getByTestId("a-button-icon")).toBeVisible();
    expect(screen.getByTestId("a-button")).toHaveTextContent("→Share");
  });

  it("draws no icon when it has none", async () => {
    await render(<Button testID="a-button" label="Share" onPress={() => undefined} />);

    expect(screen.queryByTestId("a-button-icon")).toBeNull();
  });

  it("applies the soft variant: a white pill with a card's 1pt edge, holding on the white dock", async () => {
    await render(
      <Button testID="a-button" label="Share" variant="soft" onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-button")).toHaveStyle({
      backgroundColor: lightTheme.colors.background,
      borderWidth: 1,
      borderColor: lightTheme.colors.containerBorder,
    });
  });

  it("sets the soft variant's label in the text colour", async () => {
    await render(
      <Button testID="a-button" label="Share" variant="soft" onPress={() => undefined} />,
    );

    expect(screen.getByText("Share")).toHaveStyle({ color: lightTheme.colors.text });
  });
});

describe("Button off", () => {
  it("is a solid grey, its words white, so nothing behind shows through", async () => {
    await render(<Button testID="a-button" label="Send" disabled onPress={() => undefined} />);

    const button = screen.getByTestId("a-button");
    expect(button).toHaveStyle({ backgroundColor: lightTheme.colors.controlPrimaryOff });
    expect(button).not.toHaveStyle({ opacity: 0.5 });
    expect(screen.getByText("Send")).toHaveStyle({ color: lightTheme.colors.onControlPrimary });
  });

  it.each(["soft", "secondary"] as const)("greys a %s button's words", async (variant) => {
    await render(
      <Button
        testID="a-button"
        label="Send"
        variant={variant}
        disabled
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-button")).not.toHaveStyle({ opacity: 0.5 });
    expect(screen.getByText("Send")).toHaveStyle({ color: lightTheme.colors.controlPrimaryOff });
  });
});

describe("Button loading", () => {
  async function loadingButton(onPress = () => undefined) {
    return render(<Button testID="a-button" label="Get started" loading onPress={onPress} />);
  }

  it("never spins while loading", async () => {
    await loadingButton();

    expect(screen.queryByTestId("a-button-spinner")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("keeps its words while loading", async () => {
    await loadingButton();

    expect(screen.getByText("Get started")).toBeVisible();
  });

  it("is still named by its label while loading", async () => {
    await loadingButton();

    expect(screen.getByTestId("a-button")).toHaveProp("accessibilityLabel", "Get started");
  });

  it("reports itself disabled and busy while loading", async () => {
    await loadingButton();

    expect(screen.getByTestId("a-button")).toHaveProp(
      "accessibilityState",
      expect.objectContaining({ disabled: true, busy: true }),
    );
  });

  it("does not call onPress while loading", async () => {
    const onPress = jest.fn();
    await loadingButton(onPress);

    await fireEvent.press(screen.getByTestId("a-button"));

    expect(onPress).not.toHaveBeenCalled();
  });

  it("shows no spinner and its label when not loading", async () => {
    await render(<Button testID="a-button" label="Get started" onPress={() => undefined} />);

    expect(screen.queryByTestId("a-button-spinner")).toBeNull();
    expect(screen.getByText("Get started")).toBeVisible();
  });
});
