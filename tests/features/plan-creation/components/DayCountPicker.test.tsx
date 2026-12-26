import { render, screen, fireEvent } from "@tests/helpers/render";

import type { PlanLength } from "@/types/domain";
import { DayCountPicker } from "@/features/plan-creation/components/DayCountPicker";
import { lightTheme } from "@/theme/tokens";

const CHIP = { width: 44, height: 44 };

async function renderPicker(
  value: PlanLength = 3,
  onChange: (days: PlanLength) => void = () => undefined,
) {
  return render(<DayCountPicker testID="days" value={value} onChange={onChange} />);
}

/** Lays the seven chips out 50pt apart, as `onLayout` would on a device. */
async function measureChips() {
  for (let days = 1; days <= 7; days += 1) {
    await fireEvent(screen.getByTestId(`days-${days}`), "layout", {
      nativeEvent: { layout: { x: (days - 1) * 50, y: 0, ...CHIP } },
    });
  }
}

describe("DayCountPicker", () => {
  it("picks a length when its chip is pressed", async () => {
    const onChange = jest.fn();
    await renderPicker(3, onChange);

    await fireEvent.press(screen.getByTestId("days-5"));

    expect(onChange).toHaveBeenCalledWith(5);
  });

  it("sets its lengths as plain numbers, under its name and when the plan ends", async () => {
    await renderPicker(3);

    expect(screen.getByText("LENGTH")).toBeVisible();
    expect(screen.getByText("3 DAYS · ENDS WEDNESDAY")).toBeVisible();
    for (const days of [1, 3, 7]) {
      expect(screen.getByTestId(`days-${days}`)).not.toHaveStyle({ borderWidth: 1 });
    }
  });

  describe("the ring", () => {
    it("isn't drawn until the numbers are measured", async () => {
      await renderPicker(3);

      expect(screen.queryByTestId("days-outline")).toBeNull();
    });

    it("sits on the length picked, in the text ink, letting touches through", async () => {
      await renderPicker(3);

      await measureChips();

      const outline = screen.getByTestId("days-outline");
      expect(outline).toHaveStyle({
        borderRadius: 22,
        borderColor: lightTheme.colors.text,
        transform: [{ translateX: 100 }],
      });
      expect(outline).toHaveProp("pointerEvents", "none");
    });
  });
});
