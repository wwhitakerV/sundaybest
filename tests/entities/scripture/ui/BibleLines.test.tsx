import { fireEvent, render, screen } from "@tests/helpers/render";

import { BibleLines } from "@/entities/scripture";

async function renderLines() {
  await render(
    <BibleLines
      testID="bible"
      accessibilityLabel="Your Quick Checks across the Bible"
      marks={
        new Map([
          [
            "Romans",
            [
              { tone: "correct", weight: 3 },
              { tone: "incorrect", weight: 1 },
            ],
          ],
        ])
      }
    />,
  );
  // Its lines are drawn once it knows its width, as on the phone.
  await fireEvent(screen.getByTestId("bible"), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height: 100 } },
  });
}

describe("BibleLines", () => {
  it("always draws all 66 books, Genesis to Revelation", async () => {
    await renderLines();

    expect(
      screen.getAllByTestId(/^bible-line-[^-]+$/, { includeHiddenElements: true }),
    ).toHaveLength(66);
  });

  it("fills a marked book with its marks, in order", async () => {
    await renderLines();

    const marks = screen.getAllByTestId(/^bible-line-Romans-mark-/, {
      includeHiddenElements: true,
    });
    // Correct first, from the foot, three times as tall as the one missed.
    const heights = marks.map((mark) => (mark.props.style as { height: number }).height);
    expect(marks.map((mark) => mark.props.testID as string)).toEqual([
      "bible-line-Romans-mark-0",
      "bible-line-Romans-mark-1",
    ]);
    expect((heights[0] ?? 0) / (heights[1] ?? 1)).toBeCloseTo(3);
  });

  it("leaves a book with no marks bare", async () => {
    await renderLines();

    expect(
      screen.queryAllByTestId(/^bible-line-Genesis-mark-/, { includeHiddenElements: true }),
    ).toHaveLength(0);
  });

  it("is one picture to VoiceOver, named as given", async () => {
    await renderLines();

    expect(screen.getByLabelText("Your Quick Checks across the Bible")).toBeOnTheScreen();
  });

  it("names where to find yourself under it: Genesis, Matthew, Revelation", async () => {
    await renderLines();

    for (const book of ["Genesis", "Matthew", "Revelation"]) {
      // Genesis twice: the row's invisible spacer, then the name itself.
      expect(screen.getAllByText(book, { includeHiddenElements: true }).length).toBeGreaterThan(0);
    }
  });
});
