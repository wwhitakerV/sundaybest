import { fireEvent, render, screen } from "@tests/helpers/render";

import { TranslationPill } from "@/entities/scripture";

describe("TranslationPill", () => {
  it("shows the translation, and opens Bible translation when pressed", async () => {
    const onPress = jest.fn();
    await render(<TranslationPill testID="pill" translation="ESV" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Bible translation: ESV" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("is only a label when there's nothing to open", async () => {
    await render(<TranslationPill testID="pill" translation="ESV" />);

    expect(screen.getByTestId("pill")).toHaveTextContent("ESV");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
