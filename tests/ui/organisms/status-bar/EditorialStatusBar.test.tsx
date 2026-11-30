import { fireEvent, render, screen } from "@tests/helpers/render";

import { EditorialStatusBar } from "@/ui/organisms/status-bar/EditorialStatusBar";
import { lightTheme } from "@/theme/tokens";

const time = { hours: "1", minutes: "03", spoken: "1:03 PM" };
const island = { height: 59, centerY: 29.5, timeX: 66.75, batteryX: 326.25, edged: false };
const battery = (over = {}) => ({
  level: 82,
  tone: "ink" as const,
  charging: false,
  spoken: "Battery 82 percent",
  ...over,
});

// The time and battery are hidden from VoiceOver (the bar reads them as one line), so found as hidden.
const hidden = { includeHiddenElements: true };

const renderBar = async (props: Partial<Parameters<typeof EditorialStatusBar>[0]> = {}) => {
  const onPress = jest.fn();
  await render(
    <EditorialStatusBar
      testID="bar"
      time={time}
      battery={battery()}
      tone="dark"
      layout={island}
      onPress={onPress}
      {...props}
    />,
  );
  return { onPress };
};

describe("EditorialStatusBar", () => {
  it("is as tall as the top of the screen it stands in for", async () => {
    await renderBar();

    expect(screen.getByTestId("bar")).toHaveStyle({ height: 59 });
  });

  it("shows the time, its colon set apart", async () => {
    await renderBar();

    expect(screen.getByTestId("bar-time", hidden)).toHaveTextContent("1:03");
  });

  it("draws the battery's charge as a stroke, never figures", async () => {
    await renderBar();

    expect(screen.getByTestId("bar-battery-charge", hidden)).toBeOnTheScreen();
    expect(screen.queryByText("82", hidden)).toBeNull();
  });

  it("draws no charge on an empty battery", async () => {
    await renderBar({ battery: battery({ level: 0 }) });

    expect(screen.getByTestId("bar-battery", hidden)).toBeOnTheScreen();
    expect(screen.queryByTestId("bar-battery-charge", hidden)).toBeNull();
  });

  it("cuts bolts out of the stroke while it charges", async () => {
    await renderBar({ battery: battery({ charging: true }) });

    expect(screen.getByTestId("bar-battery-bolt-0", hidden)).toBeOnTheScreen();
  });

  it("draws no bolts while it's unplugged", async () => {
    await renderBar();

    expect(screen.queryByTestId("bar-battery-bolt-0", hidden)).toBeNull();
  });

  it("has no battery when the phone can't say", async () => {
    await renderBar({ battery: null });

    expect(screen.queryByTestId("bar-battery", hidden)).toBeNull();
  });

  it("draws in white over a dark hero", async () => {
    await renderBar({ tone: "light" });

    expect(screen.getByText("1", hidden)).toHaveStyle({
      color: lightTheme.colors.statusInkOnDark,
    });
  });

  it("is read by VoiceOver as one thing: the time and the battery", async () => {
    await renderBar({ battery: battery({ spoken: "Battery 82 percent, charging" }) });

    expect(screen.getByTestId("bar")).toHaveAccessibleName("1:03 PM, Battery 82 percent, charging");
  });

  it("scrolls the page to the top when tapped, as iOS's bar does", async () => {
    const { onPress } = await renderBar();

    await fireEvent.press(screen.getByTestId("bar"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
