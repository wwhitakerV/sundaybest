import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { render, screen, fireEvent } from "@tests/helpers/render";

import { Popover } from "@/ui/organisms/Popover";
import { StatusBarOverlayProvider } from "@/ui/organisms/status-bar/overlay";
import { SFProBody } from "@/ui/typography/SFProBody";

async function popover(props: { visible?: boolean; onClose?: () => void } = {}) {
  await render(
    <Popover
      visible={props.visible ?? true}
      onClose={props.onClose ?? (() => undefined)}
      anchor={{ top: 120, right: 16 }}
      width={280}
      accessibilityLabel="Reminder time"
      testID="a-popover"
    >
      <SFProBody>Inside</SFProBody>
    </Popover>,
  );
}

describe("Popover", () => {
  it("holds what it's given, named by its label", async () => {
    await popover();

    expect(screen.getByText("Inside")).toBeOnTheScreen();
    expect(screen.getByTestId("a-popover")).toHaveAccessibleName("Reminder time");
  });

  it("isn't there while closed", async () => {
    await popover({ visible: false });

    expect(screen.queryByTestId("a-popover")).toBeNull();
  });

  it("sits at its anchor, as wide as it's asked to be", async () => {
    await popover();

    expect(screen.getByTestId("a-popover")).toHaveStyle({ top: 120, right: 16, width: 280 });
  });

  it("hugs what it holds when it's given no width", async () => {
    await render(
      <Popover
        visible
        onClose={() => undefined}
        anchor={{ top: 120, right: 16 }}
        accessibilityLabel="Reminder time"
        testID="a-popover"
      >
        <SFProBody>Inside</SFProBody>
      </Popover>,
    );

    const style = StyleSheet.flatten(
      screen.getByTestId("a-popover").props.style as StyleProp<ViewStyle>,
    );
    expect(style.width).toBeUndefined();
  });

  it("is a plain group unless it's a menu", async () => {
    await popover();

    expect(screen.getByTestId("a-popover")).not.toHaveProp("accessibilityRole");
  });

  it("closes when the page around it is tapped", async () => {
    const onClose = jest.fn<void, []>();
    await popover({ onClose });

    // Hidden from VoiceOver, which closes it with the escape gesture instead.
    await fireEvent.press(screen.getByTestId("a-popover-scrim", { includeHiddenElements: true }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("Popover and the status bar", () => {
  it("keeps the app's status bar over the popover, as iOS's stays", async () => {
    await render(
      <StatusBarOverlayProvider bar={<SFProBody testID="the-status-bar">1:03</SFProBody>}>
        <Popover
          visible
          onClose={() => undefined}
          anchor={{ top: 120, right: 16 }}
          accessibilityLabel="Reminder time"
          testID="a-popover"
        >
          <SFProBody>Inside</SFProBody>
        </Popover>
      </StatusBarOverlayProvider>,
    );

    // Beside a view modal to VoiceOver, so drawn but not read: found as hidden.
    expect(screen.getByTestId("the-status-bar", { includeHiddenElements: true })).toBeOnTheScreen();
  });
});
