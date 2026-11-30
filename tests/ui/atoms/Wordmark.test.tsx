import { render, screen } from "@tests/helpers/render";

import { Wordmark } from "@/ui/atoms/Wordmark";

describe("Wordmark", () => {
  it("is the SundayBest mark, named for VoiceOver", async () => {
    await render(<Wordmark />);

    expect(screen.getByLabelText("SundayBest")).toBeOnTheScreen();
  });

  it("forwards its testID", async () => {
    await render(<Wordmark testID="mark" />);

    expect(screen.getByTestId("mark")).toBeOnTheScreen();
  });
});
