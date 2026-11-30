import { render, screen } from "@tests/helpers/render";
import { hostsOfType } from "@tests/helpers/host-elements";

import { SettingsGroup } from "@/features/settings/components/SettingsGroup";
import type { SettingsRow } from "@/features/settings/logic/settings-sections";
import { lightTheme } from "@/theme/tokens";

const ROWS: readonly SettingsRow[] = [
  { testID: "row-one", label: "One", icon: "bell" },
  { testID: "row-two", label: "Two", icon: "book" },
];

describe("SettingsGroup", () => {
  it("edges its card with the container border", async () => {
    await render(<SettingsGroup title="General" rows={ROWS} onOpen={() => undefined} />);

    expect(screen.getByTestId("settings-group-general")).toHaveStyle({
      borderColor: lightTheme.colors.containerBorder,
    });
  });

  it("sets each row's icon on the group's own grey, with no square of its own behind it", async () => {
    await render(<SettingsGroup title="General" rows={ROWS} onOpen={() => undefined} />);

    expect(screen.getByTestId("row-one-icon", { includeHiddenElements: true })).not.toHaveStyle({
      backgroundColor: lightTheme.colors.segmentBackground,
    });
  });

  it("draws each row's icon at a row icon's size, 20", async () => {
    await render(<SettingsGroup title="General" rows={ROWS} onOpen={() => undefined} />);

    expect(
      hostsOfType(
        "RNSVGSvgView",
        screen.getByTestId("row-one-icon", { includeHiddenElements: true }),
      )[0]?.props.width,
    ).toBe(20);
  });
});
