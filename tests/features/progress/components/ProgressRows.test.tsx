import { render, screen } from "@tests/helpers/render";

import { ProgressRows } from "@/features/progress/components/ProgressRows";

const ROWS = {
  word: { title: "61 passages", line: "The Word · 23 books" },
  words: { title: "14 reflections", line: "Your words · on this phone" },
  quickCheck: { title: "0 Quick Checks", line: "None taken yet" },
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

  it("leads each row with its count, its page and a fact under it", async () => {
    await render(<ProgressRows {...ROWS} />);

    expect(screen.getByTestId("progress-row-word")).toHaveTextContent(
      "61 passagesThe Word · 23 books",
    );
  });

  it("shows a row at zero rather than leaving it out", async () => {
    await render(<ProgressRows {...ROWS} />);

    expect(screen.getByTestId("progress-row-quickCheck")).toHaveTextContent(
      "0 Quick ChecksNone taken yet",
    );
  });

  it("sets its heading over the rows when it's given one", async () => {
    await render(<ProgressRows {...ROWS} heading="PROGRESS TOTALS" />);

    expect(screen.getByTestId("progress-rows-heading")).toHaveTextContent("PROGRESS TOTALS");
  });

  it("has no heading when it isn't given one", async () => {
    await render(<ProgressRows {...ROWS} />);

    expect(screen.queryByTestId("progress-rows-heading")).toBeNull();
  });
});
