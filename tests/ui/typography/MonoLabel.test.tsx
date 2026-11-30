import { render, screen } from "@tests/helpers/render";

import { lightTheme } from "@/theme/tokens";
import { MonoLabel } from "@/ui/typography/MonoLabel";

const { typography, colors } = lightTheme;

describe("MonoLabel", () => {
  it("defaults to the label variant", async () => {
    await render(<MonoLabel testID="text">Hello</MonoLabel>);

    expect(screen.getByTestId("text")).toHaveStyle(typography.metaLabel);
  });

  it("defaults to the text colour", async () => {
    await render(<MonoLabel testID="text">Hello</MonoLabel>);

    expect(screen.getByTestId("text")).toHaveStyle({ color: colors.text });
  });

  it.each([
    ["label", "metaLabel"],
    ["labelTracked", "metaLabelTracked"],
    ["date", "tileDate"],
    ["dayStrip", "dayStrip"],
    ["emphasis", "metaEmphasis"],
    ["kicker", "kicker"],
  ] as const)("sets the %s variant in the %s token", async (variant, token) => {
    await render(
      <MonoLabel testID="text" variant={variant}>
        Hello
      </MonoLabel>,
    );

    const expected = new Map(Object.entries(typography)).get(token);
    expect(expected).toBeDefined();
    expect(screen.getByTestId("text")).toHaveStyle(expected);
  });
});
