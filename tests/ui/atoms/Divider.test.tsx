import { render, screen } from "@tests/helpers/render";

import { lightTheme } from "@/theme/tokens";
import { Divider } from "@/ui/atoms/Divider";

describe("Divider", () => {
  it("forwards testID to the outermost view", async () => {
    await render(<Divider testID="a-divider" />);

    expect(screen.getByTestId("a-divider")).toBeVisible();
  });

  it("draws a thin line in the divider colour", async () => {
    await render(<Divider testID="a-divider" />);

    expect(screen.getByTestId("a-divider")).toHaveStyle({
      height: 1,
      backgroundColor: lightTheme.colors.divider,
    });
  });
});
