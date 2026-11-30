import { render, screen } from "@tests/helpers/render";

import { lightTheme } from "@/theme/tokens";
import { SFProBody } from "@/ui/typography/SFProBody";

const { typography, colors } = lightTheme;

describe("SFProBody", () => {
  it("defaults to the body variant", async () => {
    await render(<SFProBody testID="text">Hello</SFProBody>);

    expect(screen.getByTestId("text")).toHaveStyle(typography.body);
  });

  it.each([
    ["body", "body"],
    ["bodyLoose", "bodyLoose"],
    ["listItem", "listItem"],
    ["label", "label"],
    ["reading", "reading"],
    ["detail", "cardDetail"],
    ["rowDetail", "rowDetail"],
    ["letter", "dayLetter"],
  ] as const)("sets the %s variant in the %s token", async (variant, token) => {
    await render(
      <SFProBody testID="text" variant={variant}>
        Hello
      </SFProBody>,
    );

    const expected = new Map(Object.entries(typography)).get(token);
    expect(expected).toBeDefined();
    expect(screen.getByTestId("text")).toHaveStyle(expected);
  });

  it("shows its children", async () => {
    await render(<SFProBody>Hello there</SFProBody>);

    expect(screen.getByText("Hello there")).toBeOnTheScreen();
  });

  it("defaults to the text colour", async () => {
    await render(<SFProBody testID="text">Hello</SFProBody>);

    expect(screen.getByTestId("text")).toHaveStyle({ color: colors.text });
  });

  it("takes the colour of a non-default tone", async () => {
    await render(
      <SFProBody testID="text" tone="textMuted">
        Hello
      </SFProBody>,
    );

    expect(screen.getByTestId("text")).toHaveStyle({ color: colors.textMuted });
  });

  it("applies a layout style on top of the variant", async () => {
    await render(
      <SFProBody testID="text" style={{ marginTop: 4 }}>
        Hello
      </SFProBody>,
    );

    expect(screen.getByTestId("text")).toHaveStyle({ marginTop: 4, ...typography.body });
  });

  it("forwards numberOfLines", async () => {
    await render(
      <SFProBody testID="text" numberOfLines={2}>
        Hello
      </SFProBody>,
    );

    expect(screen.getByTestId("text").props.numberOfLines).toBe(2);
  });

  it("forwards accessibilityRole and accessibilityLabel", async () => {
    await render(
      <SFProBody testID="text" accessibilityRole="header" accessibilityLabel="Greeting">
        Hello
      </SFProBody>,
    );

    expect(screen.getByRole("header", { name: "Greeting" })).toBeOnTheScreen();
  });
});
