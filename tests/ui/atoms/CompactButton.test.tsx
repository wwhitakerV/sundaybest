import { Text } from "react-native";
import { render, screen, fireEvent } from "@tests/helpers/render";
import { Play } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";

import { lightTheme } from "@/theme/tokens";

import { CompactButton } from "@/ui/atoms/CompactButton";

/** Stands in for an icon, so where it lands in the button can be read. */
const Marker = (() => <Text>→</Text>) as unknown as LucideIcon;

describe("CompactButton", () => {
  it("sits centred in its row by default", async () => {
    await render(
      <CompactButton testID="a-compact" label="Go" tone="light" onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-compact")).toHaveStyle({ alignSelf: "center" });
  });

  it("can sit at the start of its row instead", async () => {
    await render(
      <CompactButton
        testID="a-compact"
        label="Go"
        tone="light"
        align="start"
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-compact")).toHaveStyle({ alignSelf: "flex-start" });
  });

  it("shows its label, and is named by it", async () => {
    await render(
      <CompactButton
        testID="a-compact"
        label="Continue Day 2"
        tone="light"
        onPress={() => undefined}
      />,
    );

    expect(screen.getByText("Continue Day 2")).toBeVisible();
    expect(screen.getByTestId("a-compact")).toHaveAccessibleName("Continue Day 2");
  });

  it("is white with dark words on a dark colour", async () => {
    await render(
      <CompactButton
        testID="a-compact"
        label="Go"
        icon={Play}
        tone="light"
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-compact")).toHaveStyle({ backgroundColor: "#FFFFFF" });
    expect(screen.getByText("Go")).toHaveStyle({ color: "#08090A" });
  });

  it("is black with white words on a light colour", async () => {
    await render(
      <CompactButton testID="a-compact" label="Go" tone="dark" onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-compact")).toHaveStyle({ backgroundColor: "#08090A" });
    expect(screen.getByText("Go")).toHaveStyle({ color: "#FFFFFF" });
  });

  it("is plain words in ink, with no fill, under something it captions", async () => {
    await render(
      <CompactButton testID="a-compact" label="Go" tone="plain" onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-compact")).toHaveStyle({ backgroundColor: "transparent" });
    expect(screen.getByText("Go")).toHaveStyle({ color: lightTheme.colors.text });
  });

  it("calls onPress when pressed", async () => {
    const onPress = jest.fn();
    await render(<CompactButton testID="a-compact" label="Go" tone="light" onPress={onPress} />);

    await fireEvent.press(screen.getByTestId("a-compact"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("can show just its icon, in a circle, still named by its label", async () => {
    await render(
      <CompactButton
        testID="a-compact"
        label="Continue Day 2"
        icon={Play}
        iconOnly
        tone="light"
        onPress={() => undefined}
      />,
    );

    expect(screen.queryByText("Continue Day 2")).toBeNull();
    expect(screen.getByTestId("a-compact")).toHaveAccessibleName("Continue Day 2");
    expect(screen.getByTestId("a-compact")).toHaveStyle({ width: 44, height: 44 });
  });

  it("puts its icon before the label by default", async () => {
    await render(
      <CompactButton
        testID="a-compact"
        label="Play now"
        icon={Marker}
        tone="accent"
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-compact")).toHaveTextContent("→Play now");
  });

  it("can put its icon after the label, as a way forward", async () => {
    await render(
      <CompactButton
        testID="a-compact"
        label="Play now"
        icon={Marker}
        iconPosition="end"
        tone="accent"
        onPress={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-compact")).toHaveTextContent("Play now→");
  });

  it("is soft: the segment fill and a 1pt container border, with dark words", async () => {
    await render(
      <CompactButton testID="a-compact" label="Go" tone="soft" onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-compact")).toHaveStyle({
      backgroundColor: lightTheme.colors.segmentBackground,
      borderWidth: 1,
      borderColor: lightTheme.colors.containerBorder,
    });
    expect(screen.getByText("Go")).toHaveStyle({ color: lightTheme.colors.inkOnLight });
  });
});
