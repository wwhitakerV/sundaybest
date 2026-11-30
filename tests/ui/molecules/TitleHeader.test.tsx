import { Text } from "react-native";
import { render, screen } from "@tests/helpers/render";

import { TitleHeader } from "@/ui/molecules/TitleHeader";

describe("TitleHeader", () => {
  it("shows the title in the screen-title role", async () => {
    await render(<TitleHeader title="Plans" />);

    expect(screen.getByText("Plans")).toHaveStyle({ fontSize: 29, fontWeight: "500" });
  });

  it("keeps a header button's height with no actions, so the page below never shifts", async () => {
    await render(<TitleHeader title="Plans" />);

    expect(screen.getByTestId("title-header")).toHaveStyle({ minHeight: 44 });
  });

  it("renders its actions", async () => {
    await render(<TitleHeader title="Plans" actions={<Text>Action</Text>} />);

    expect(screen.getByText("Action")).toBeVisible();
  });
});
