import { render, screen, fireEvent } from "@tests/helpers/render";

import { SettingsSubpageHeader } from "@/features/settings/components/SettingsSubpageHeader";

describe("SettingsSubpageHeader", () => {
  it("shows the given title", async () => {
    await render(
      <SettingsSubpageHeader testID="a-header" title="Daily reminder" onBack={() => undefined} />,
    );

    expect(screen.getByText("Daily reminder")).toBeVisible();
  });

  it("calls onBack when the back button is pressed", async () => {
    const onBack = jest.fn();
    await render(
      <SettingsSubpageHeader testID="a-header" title="Daily reminder" onBack={onBack} />,
    );

    await fireEvent.press(screen.getByTestId("a-header-back-button"));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
