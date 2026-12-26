import { fireEvent, render, screen } from "@tests/helpers/render";
import { lookWhenPressed } from "@tests/helpers/pressed";

import { FieldPasteButton } from "@/features/plan-creation/components/FieldPasteButton";

describe("FieldPasteButton", () => {
  it("fills its field's height, a 44pt tap however slim the field", async () => {
    const onPress = jest.fn();
    await render(<FieldPasteButton testID="paste" onPress={onPress} />);

    const paste = screen.getByTestId("paste");
    expect(paste).toHaveStyle({ minHeight: 38, alignSelf: "stretch" });
    expect(paste.props.hitSlop).toBe(3);
    await fireEvent.press(paste);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("says Paste", async () => {
    await render(<FieldPasteButton testID="paste" onPress={jest.fn()} />);

    expect(screen.getByText("Paste")).toBeVisible();
  });

  it("doesn't change when pressed: no control in the app does", async () => {
    await render(<FieldPasteButton testID="paste" onPress={jest.fn()} />);

    expect(lookWhenPressed("paste")).toEqual(lookWhenPressed("paste", false));
  });
});
