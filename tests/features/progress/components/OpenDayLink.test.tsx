import { fireEvent, render, screen } from "@tests/helpers/render";

import { OpenDayLink } from "@/features/progress/components/OpenDayLink";
import { controlHeight } from "@/theme";

describe("OpenDayLink", () => {
  it("opens its day, named for VoiceOver", async () => {
    const onPress = jest.fn();
    await render(<OpenDayLink testID="link" dayNumber={3} onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Open Day 3" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("is tapped at Apple's 44pt, though it's drawn as a line of text", async () => {
    await render(<OpenDayLink testID="link" dayNumber={3} onPress={jest.fn()} />);

    expect(screen.getByTestId("link")).toHaveStyle({ minHeight: controlHeight.hitTarget });
  });
});
