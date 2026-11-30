import { Text } from "react-native";
import { act, render, screen, fireEvent } from "@tests/helpers/render";
import { hostsOfType } from "@tests/helpers/host-elements";

import { lightTheme } from "@/theme/tokens";

import { BottomSheet } from "@/ui/organisms/BottomSheet";
import { StatusBarOverlayProvider } from "@/ui/organisms/status-bar/overlay";

function sheet(props: { visible: boolean; onClose?: () => void }) {
  return (
    <BottomSheet
      visible={props.visible}
      onClose={props.onClose ?? (() => undefined)}
      testID="a-sheet"
      accessibilityLabel="Reading settings"
    >
      <Text>Inside the sheet</Text>
    </BottomSheet>
  );
}

describe("BottomSheet", () => {
  it("shows its children when visible", async () => {
    await render(sheet({ visible: true }));

    expect(screen.getByTestId("a-sheet")).toBeVisible();
    expect(screen.getByText("Inside the sheet")).toBeVisible();
  });

  it("is not rendered when not visible", async () => {
    await render(sheet({ visible: false }));

    expect(screen.queryByTestId("a-sheet")).toBeNull();
    expect(screen.queryByText("Inside the sheet")).toBeNull();
  });

  // The scrim is hidden from VoiceOver (the sheet is modal to it), so it's
  // found among hidden elements; a tap still lands on it.
  it("calls onClose when the scrim is tapped", async () => {
    const onClose = jest.fn();
    await render(sheet({ visible: true, onClose }));

    await fireEvent.press(screen.getByTestId("a-sheet-scrim", { includeHiddenElements: true }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("does not close when the sheet itself is tapped", async () => {
    const onClose = jest.fn();
    await render(sheet({ visible: true, onClose }));

    await fireEvent.press(screen.getByText("Inside the sheet"));

    expect(onClose).not.toHaveBeenCalled();
  });

  it("marks the sheet as modal to a screen reader, and names it", async () => {
    await render(sheet({ visible: true }));

    expect(screen.getByTestId("a-sheet")).toHaveProp("accessibilityViewIsModal", true);
    expect(screen.getByTestId("a-sheet")).toHaveProp("accessibilityLabel", "Reading settings");
  });

  it("shows its label as a title inside the sheet", async () => {
    await render(sheet({ visible: true }));

    expect(screen.getByRole("header", { name: "Reading settings" })).toBeVisible();
  });

  it("calls onClose on the accessibility escape gesture", async () => {
    const onClose = jest.fn();
    await render(sheet({ visible: true, onClose }));

    await fireEvent(screen.getByTestId("a-sheet"), "accessibilityEscape");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("leaves its animating to itself, not the Modal", async () => {
    await render(sheet({ visible: true }));

    expect(hostsOfType("Modal")[0]?.props).toHaveProperty("animationType", "none");
  });

  it("sets its grabber 14pt below its top edge", async () => {
    await render(sheet({ visible: true }));

    expect(screen.getByTestId("a-sheet", { includeHiddenElements: true })).toHaveStyle({
      paddingTop: 14,
    });
  });

  it("draws its grabber in the grabber colour", async () => {
    await render(sheet({ visible: true }));

    expect(screen.getByTestId("a-sheet-grabber", { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: lightTheme.colors.grabber,
    });
  });

  describe("leaving", () => {
    afterEach(() => {
      jest.useRealTimers();
    });

    // Staying mounted while it slides away is `usePresence`'s, tested there:
    // this helper's Expo Router testing library runs Reanimated's mock, where
    // every animation ends at once.
    it("is gone once its exit has run", async () => {
      jest.useFakeTimers();
      const { rerender } = await render(sheet({ visible: true }));

      await rerender(sheet({ visible: false }));
      await act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(screen.queryByTestId("a-sheet", { includeHiddenElements: true })).toBeNull();
    });
  });
});

describe("BottomSheet and the status bar", () => {
  it("keeps the app's status bar over the sheet and its scrim, as iOS's stays", async () => {
    await render(
      <StatusBarOverlayProvider bar={<Text testID="the-status-bar">1:03</Text>}>
        {sheet({ visible: true })}
      </StatusBarOverlayProvider>,
    );

    // Beside a view modal to VoiceOver, so drawn but not read: found as hidden.
    expect(screen.getByTestId("the-status-bar", { includeHiddenElements: true })).toBeOnTheScreen();
  });
});
