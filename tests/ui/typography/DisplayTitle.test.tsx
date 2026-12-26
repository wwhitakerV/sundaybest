import { render, screen } from "@tests/helpers/render";

import { lightTheme } from "@/theme/tokens";
import { DisplayTitle } from "@/ui/typography/DisplayTitle";

const { typography, colors } = lightTheme;

describe("DisplayTitle", () => {
  it("sets the display type", async () => {
    await render(<DisplayTitle testID="text">Hello</DisplayTitle>);

    expect(screen.getByTestId("text")).toHaveStyle(typography.display);
  });

  it("defaults to the text colour", async () => {
    await render(<DisplayTitle testID="text">Hello</DisplayTitle>);

    expect(screen.getByTestId("text")).toHaveStyle({ color: colors.text });
  });

  it("sets a film's story in its own size", async () => {
    await render(
      <DisplayTitle variant="filmStory" testID="text">
        Hello
      </DisplayTitle>,
    );

    expect(screen.getByTestId("text")).toHaveStyle(typography.filmStory);
  });
});
