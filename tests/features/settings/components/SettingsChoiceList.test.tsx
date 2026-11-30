import { render, screen } from "@tests/helpers/render";
import { hostsOfType } from "@tests/helpers/host-elements";

import { SettingsChoiceList } from "@/features/settings/components/SettingsChoiceList";
import { lightTheme } from "@/theme/tokens";

describe("SettingsChoiceList", () => {
  it("gives each choice a row's height: 64 at least, as every list row has", async () => {
    await render(
      <SettingsChoiceList
        testID="choices"
        choices={[
          { value: "BSB", label: "Berean Standard Bible" },
          { value: "ESV", label: "English Standard Version" },
        ]}
        value="BSB"
        onChange={jest.fn()}
      />,
    );

    expect(screen.getByTestId("choices-ESV")).toHaveStyle({ minHeight: 64 });
  });

  it("ends the chosen row in a black checkmark, as iOS Settings does, and the rest in nothing", async () => {
    await render(
      <SettingsChoiceList
        testID="choices"
        choices={[
          { value: "BSB", label: "Berean Standard Bible" },
          { value: "ESV", label: "English Standard Version" },
        ]}
        value="BSB"
        onChange={jest.fn()}
      />,
    );

    expect(
      hostsOfType("RNSVGSvgView", screen.getByTestId("choices-BSB-check"))[0]?.props.stroke,
    ).toBe(lightTheme.colors.text);
    expect(screen.queryByTestId("choices-ESV-check")).toBeNull();
    expect(screen.queryByTestId("choices-BSB-radio")).toBeNull();
  });
});
