import { render, screen, fireEvent } from "@tests/helpers/render";
import { Zap } from "lucide-react-native";

import { lightTheme } from "@/theme/tokens";
import { CategoryChip } from "@/features/fun/components/CategoryChip";

describe("CategoryChip", () => {
  it("is a 44 pt-tall button named by its label", async () => {
    await render(
      <CategoryChip
        testID="a-chip"
        label="Streaks"
        icon={Zap}
        selected={false}
        onPress={() => undefined}
      />,
    );

    const chip = screen.getByTestId("a-chip");
    expect(chip).toHaveStyle({ height: 44 });
    expect(chip).toHaveAccessibleName("Streaks");
  });

  it("is white with a hairline border when it isn't picked", async () => {
    await render(
      <CategoryChip testID="a-chip" label="Streaks" selected={false} onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-chip")).toHaveStyle({
      backgroundColor: lightTheme.colors.background,
      borderColor: lightTheme.colors.hairline,
    });
    expect(screen.getByTestId("a-chip")).not.toBeSelected();
  });

  it("fills a soft grey, with a stronger label, when it's picked", async () => {
    await render(
      <CategoryChip testID="a-chip" label="Streaks" selected onPress={() => undefined} />,
    );

    expect(screen.getByTestId("a-chip")).toHaveStyle({
      backgroundColor: lightTheme.colors.segmentActiveBackground,
    });
    expect(screen.getByTestId("a-chip")).toBeSelected();
    expect(screen.getByText("Streaks")).toHaveStyle({
      color: lightTheme.colors.text,
      fontWeight: "600",
    });
  });

  it("calls onPress when pressed", async () => {
    const onPress = jest.fn();
    await render(
      <CategoryChip testID="a-chip" label="Streaks" selected={false} onPress={onPress} />,
    );

    await fireEvent.press(screen.getByTestId("a-chip"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
