import { render, screen, fireEvent } from "@tests/helpers/render";

import { ReadingSheet } from "@/features/plans/components/ReadingSheet";

async function showSheet(overrides: Partial<Parameters<typeof ReadingSheet>[0]> = {}) {
  const props = {
    visible: true,
    onClose: jest.fn<void, []>(),
    textOffset: 0,
    onTextOffsetChange: jest.fn<void, [number]>(),
    paper: "cloud" as const,
    onPaperChange: jest.fn<void, [string]>(),
    ...overrides,
  };
  await render(<ReadingSheet {...props} />);
  return props;
}

describe("ReadingSheet", () => {
  it("is not shown when it isn't visible", async () => {
    await showSheet({ visible: false });

    expect(screen.queryByTestId("study-reading-sheet")).toBeNull();
  });

  it("shows the Text size and Paper sections", async () => {
    await showSheet();

    expect(screen.getByTestId("study-reading-sheet")).toBeVisible();
    expect(screen.getByText("Text size")).toBeVisible();
    expect(screen.getByText("Paper")).toBeVisible();
    expect(screen.getByTestId("study-reading-text-size")).toBeVisible();
    expect(screen.getByTestId("study-reading-paper")).toBeVisible();
  });

  it("asks for a step larger from the scale's increase", async () => {
    const props = await showSheet({ textOffset: 2 });

    await fireEvent.press(screen.getByTestId("study-reading-text-size-increase"));

    expect(props.onTextOffsetChange).toHaveBeenCalledWith(4);
  });

  it("asks for a step smaller from the scale's decrease", async () => {
    const props = await showSheet({ textOffset: 2 });

    await fireEvent.press(screen.getByTestId("study-reading-text-size-decrease"));

    expect(props.onTextOffsetChange).toHaveBeenCalledWith(0);
  });

  it("limits the scale to the store's -4 to 8 range in steps of 2", async () => {
    await showSheet();

    expect(screen.getAllByTestId(/^study-reading-text-size-tick-/)).toHaveLength(7);
  });

  it("doesn't go past the largest size", async () => {
    const props = await showSheet({ textOffset: 8 });

    await fireEvent.press(screen.getByTestId("study-reading-text-size-increase"));

    expect(props.onTextOffsetChange).not.toHaveBeenCalled();
  });

  it("doesn't go past the smallest size", async () => {
    const props = await showSheet({ textOffset: -4 });

    await fireEvent.press(screen.getByTestId("study-reading-text-size-decrease"));

    expect(props.onTextOffsetChange).not.toHaveBeenCalled();
  });

  it("reports the paper picked", async () => {
    const props = await showSheet();

    await fireEvent.press(screen.getByTestId("study-reading-paper-strato"));

    expect(props.onPaperChange).toHaveBeenCalledWith("strato");
  });

  it("shows the current paper as selected", async () => {
    await showSheet({ paper: "cream" });

    expect(screen.getByRole("radio", { name: "Cream" })).toBeSelected();
  });

  it("closes when the scrim is tapped", async () => {
    const props = await showSheet();

    await fireEvent.press(
      screen.getByTestId("study-reading-sheet-scrim", { includeHiddenElements: true }),
    );

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    [0, "Default"],
    [2, "2 points larger"],
    [-4, "4 points smaller"],
  ])("reads the scale at an offset of %i as %s", async (textOffset, text) => {
    await showSheet({ textOffset });

    expect(screen.getByTestId("study-reading-text-size")).toHaveProp(
      "accessibilityValue",
      expect.objectContaining({ text }),
    );
  });
});
