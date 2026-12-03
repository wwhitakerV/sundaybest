import { render, screen } from "@tests/helpers/render";

import { ProgressRows } from "@/features/progress/components/ProgressRows";

const ROWS = {
  word: "23 passages across 9 books",
  words: "17 reflections, kept on this phone",
  quickCheck: "14 right · 4 missed",
  onOpenWord: jest.fn(),
  onOpenWords: jest.fn(),
  onOpenQuickCheck: jest.fn(),
};

describe("ProgressRows", () => {
  it("brings each row in on its own, one after another, when asked to arrive", async () => {
    await render(<ProgressRows {...ROWS} arriveFrom={3} />);

    for (const key of ["word", "words", "quickCheck"]) {
      expect(screen.getByTestId(`progress-row-${key}-arrival`)).toBeOnTheScreen();
    }
  });

  it("simply shows its rows when not asked to arrive", async () => {
    await render(<ProgressRows {...ROWS} />);

    expect(screen.queryByTestId("progress-row-word-arrival")).toBeNull();
    expect(screen.getByTestId("progress-row-word")).toBeOnTheScreen();
  });
});
