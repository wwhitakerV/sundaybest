import { fireEvent, render, screen } from "@tests/helpers/render";

import {
  GenerationBar,
  type GenerationBarProps,
} from "@/features/plan-creation/components/GenerationBar";
import type { GenerationBarView } from "@/features/plan-creation/logic/generation-bar";
import { lightTheme } from "@/theme/tokens";
import { FLOATING_NAV_BAR } from "@/ui/organisms/floatingNavBar";

const building: GenerationBarView = { kind: "building", id: "generation-1", percent: 62, more: 0 };
const ready: GenerationBarView = {
  kind: "ready",
  id: "generation-1",
  planId: "plan-1",
  title: "Break free",
};
const failed: GenerationBarView = {
  kind: "failed",
  id: "generation-1",
  startKey: null,
  reason: "We couldn’t create this plan right now. Please try again.",
  action: "retry",
};

const handlers = {
  onDismiss: jest.fn(),
  onOpen: jest.fn(),
  onExpand: jest.fn(),
  onRetry: jest.fn(),
  onChooseAnother: jest.fn(),
};

async function renderBar(view: GenerationBarView, overrides: Partial<GenerationBarProps> = {}) {
  return render(<GenerationBar testID="generation-bar" view={view} {...handlers} {...overrides} />);
}

beforeEach(() => jest.clearAllMocks());

describe("GenerationBar", () => {
  it.each([building, ready, failed])(
    "can always be dismissed, from the X at its start ($kind)",
    async (view) => {
      await renderBar(view);

      await fireEvent.press(screen.getByTestId("generation-bar-dismiss"));

      expect(screen.getByTestId("generation-bar-dismiss")).toHaveAccessibleName("Dismiss");
      expect(handlers.onDismiss).toHaveBeenCalledTimes(1);
    },
  );

  it("sets its X in the pill's rounded start, a little narrower than the pill is tall", async () => {
    await renderBar(building);

    expect(screen.getByTestId("generation-bar-dismiss")).toHaveStyle({
      width: FLOATING_NAV_BAR.capsuleHeight - 10,
    });
  });

  it("is a pill, divided after its X", async () => {
    await renderBar(building);

    expect(screen.getByTestId("generation-bar")).toHaveStyle({ borderRadius: 999 });
    expect(screen.getByTestId("generation-bar-divider")).toBeOnTheScreen();
  });

  describe("while a plan is being built", () => {
    it("says so, how far along it is, and fills its line that far", async () => {
      await renderBar(building);

      expect(screen.getByText("Creating your plan")).toBeVisible();
      expect(screen.getByText("62%")).toBeVisible();
      expect(screen.getByTestId("generation-bar-progress")).toHaveStyle({
        width: "62%",
        backgroundColor: lightTheme.colors.accent,
      });
    });

    it("is drawn in the primary control's colours", async () => {
      await renderBar(building);

      expect(screen.getByTestId("generation-bar")).toHaveStyle({
        backgroundColor: lightTheme.colors.controlPrimary,
      });
    });

    it("counts every plan being built", async () => {
      await renderBar({ ...building, more: 1 });

      expect(screen.getByText("Creating 2 plans")).toBeVisible();
    });

    it("opens the build's steps when tapped", async () => {
      await renderBar(building);

      await fireEvent.press(screen.getByTestId("generation-bar-details"));

      expect(handlers.onExpand).toHaveBeenCalledTimes(1);
    });
  });

  describe("once the plan is ready", () => {
    it("says so in green, with the plan's title", async () => {
      await renderBar(ready);

      expect(screen.getByText("Your plan is ready")).toBeVisible();
      expect(screen.getByText("Break free")).toBeVisible();
      expect(screen.getByTestId("generation-bar")).toHaveStyle({
        backgroundColor: lightTheme.colors.success,
      });
    });

    it("writes its words in white on the green, its divider a faint white", async () => {
      await renderBar(ready);

      expect(screen.getByText("Your plan is ready")).toHaveStyle({
        color: lightTheme.colors.onSuccessBright,
      });
      expect(screen.getByText("Break free")).toHaveStyle({
        color: lightTheme.colors.onSuccessBright,
      });
      expect(screen.getByTestId("generation-bar-divider")).toHaveStyle({
        backgroundColor: lightTheme.colors.onSuccessBrightFaint,
      });
    });

    it("opens the plan", async () => {
      await renderBar(ready);

      await fireEvent.press(screen.getByTestId("generation-bar-open"));

      expect(handlers.onOpen).toHaveBeenCalledTimes(1);
    });
  });

  describe("when the plan couldn't be built", () => {
    it("says so, with the reason", async () => {
      await renderBar(failed);

      expect(screen.getByText("Couldn't create your plan")).toBeVisible();
      expect(screen.getByText(failed.kind === "failed" ? failed.reason : "")).toBeVisible();
    });

    it("leaves trying again to the build's sheet, which it opens", async () => {
      await renderBar(failed);

      await fireEvent.press(screen.getByTestId("generation-bar-details"));

      expect(handlers.onExpand).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId("generation-bar-retry")).toBeNull();
      expect(handlers.onRetry).not.toHaveBeenCalled();
    });

    it("leaves choosing another sermon to the build's sheet, too", async () => {
      await renderBar({ ...failed, action: "chooseAnother" });

      expect(screen.queryByTestId("generation-bar-choose-another")).toBeNull();
      expect(handlers.onChooseAnother).not.toHaveBeenCalled();
    });
  });
});
