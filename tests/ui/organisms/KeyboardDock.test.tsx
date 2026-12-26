import { Text } from "react-native";
import { render, screen, within } from "@tests/helpers/render";

import { FLOATING_NAV_BAR, getFloatingNavBarBottom } from "@/ui/organisms/floatingNavBar";
import { KeyboardDock } from "@/ui/organisms/KeyboardDock";

const renderDock = (typing: boolean, notice?: boolean) =>
  render(
    <KeyboardDock
      testID="dock"
      aside={<Text>close</Text>}
      typing={typing}
      {...(notice && { notice: <Text>why not</Text> })}
    >
      <Text>field</Text>
    </KeyboardDock>,
  );

describe("KeyboardDock", () => {
  it("rests exactly where the tab bar's pill does, on its tint", async () => {
    await renderDock(false);

    expect(screen.getByTestId("dock")).toHaveStyle({
      position: "absolute",
      left: FLOATING_NAV_BAR.sideMargin,
      right: FLOATING_NAV_BAR.sideMargin,
      bottom: getFloatingNavBarBottom(0),
    });
    expect(screen.getByTestId("dock-tint")).toBeOnTheScreen();
    expect(screen.getByText("field")).toBeVisible();
  });

  it("offers what's beside the field only while typing", async () => {
    await renderDock(false);
    expect(screen.queryByText("close")).toBeNull();

    await renderDock(true);
    expect(screen.getByText("close")).toBeOnTheScreen();
  });

  it("floats a notice just over the field, and none without one", async () => {
    await renderDock(false);
    expect(screen.queryByTestId("dock-notice")).toBeNull();

    await renderDock(false, true);
    const notice = screen.getByTestId("dock-notice");
    expect(within(notice).getByText("why not")).toBeVisible();
    expect(notice).toHaveStyle({ position: "absolute", bottom: "100%" });
  });
});
