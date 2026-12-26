import { render, screen, fireEvent } from "@tests/helpers/render";

import { QuickCheckToggle } from "@/features/plan-creation/components/QuickCheckToggle";

describe("QuickCheckToggle", () => {
  it("is a ruled section that says what it adds, with the app's own toggle", async () => {
    await render(<QuickCheckToggle testID="a-toggle" value onChange={() => undefined} />);

    expect(screen.getByText("QUICK CHECK")).toBeVisible();
    expect(screen.getByText("A short quiz after each day’s study.")).toBeVisible();
    expect(screen.getByTestId("a-toggle")).toHaveProp("accessibilityRole", "switch");
    expect(screen.getByTestId("a-toggle")).toHaveProp("accessibilityState", {
      checked: true,
      disabled: false,
    });
  });

  it("turns the Quick Check off when pressed while on", async () => {
    const onChange = jest.fn<void, [boolean]>();
    await render(<QuickCheckToggle testID="a-toggle" value onChange={onChange} />);

    await fireEvent.press(screen.getByTestId("a-toggle"));

    expect(onChange).toHaveBeenCalledWith(false);
  });
});
