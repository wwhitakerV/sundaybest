import { lightTheme } from "@/theme/tokens";
import { render, screen, fireEvent } from "@tests/helpers/render";

import { READING_PAPERS } from "@/theme";
import { PaperPicker } from "@/features/plans/components/PaperPicker";

describe("PaperPicker", () => {
  it("offers the four papers, in order", () => {
    render(<PaperPicker testID="paper" selected="cloud" onSelect={() => undefined} />);

    for (const paper of READING_PAPERS) {
      expect(screen.getByTestId(`paper-${paper.id}`)).toBeVisible();
    }
    expect(screen.getAllByRole("radio")).toHaveLength(4);
  });

  it("names each paper under its swatch", () => {
    render(<PaperPicker testID="paper" selected="cloud" onSelect={() => undefined} />);

    for (const label of ["Cloud", "Cream", "Strato", "Night"]) {
      expect(screen.getByRole("radio", { name: label })).toBeVisible();
      expect(screen.getByText(label)).toBeVisible();
    }
  });

  it("edges each swatch as every card is", () => {
    render(<PaperPicker testID="paper" selected="cloud" onSelect={() => undefined} />);

    for (const paper of READING_PAPERS) {
      expect(screen.getByTestId(`paper-${paper.id}-swatch`)).toHaveStyle({
        borderColor: lightTheme.colors.containerBorder,
      });
    }
  });

  it("paints each swatch in its paper's colour", () => {
    render(<PaperPicker testID="paper" selected="cloud" onSelect={() => undefined} />);

    for (const paper of READING_PAPERS) {
      expect(screen.getByTestId(`paper-${paper.id}-swatch`)).toHaveStyle({
        backgroundColor: paper.theme.colors.background,
      });
    }
  });

  it("marks only the selected paper as selected", () => {
    render(<PaperPicker testID="paper" selected="strato" onSelect={() => undefined} />);

    expect(screen.getByRole("radio", { name: "Strato" })).toBeSelected();
    expect(screen.getByRole("radio", { name: "Cloud" })).not.toBeSelected();
    expect(screen.getByRole("radio", { name: "Night" })).not.toBeSelected();
  });

  it("calls onSelect with the paper's id when one is pressed", () => {
    const onSelect = jest.fn<void, [string]>();
    render(<PaperPicker testID="paper" selected="cloud" onSelect={onSelect} />);

    fireEvent.press(screen.getByTestId("paper-night"));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("night");
  });

  it("draws a single active border", () => {
    render(<PaperPicker testID="paper" selected="cream" onSelect={() => undefined} />);

    expect(screen.getAllByTestId("paper-indicator")).toHaveLength(1);
  });

  it("puts the border on the selected swatch as soon as the row is laid out, with no slide", () => {
    render(<PaperPicker testID="paper" selected="strato" onSelect={() => undefined} />);

    fireEvent(screen.getByTestId("paper"), "layout", {
      nativeEvent: { layout: { width: 400, height: 140, x: 0, y: 0 } },
    });

    const swatch = (400 - 2 * 6 - 12 * 3) / 4;
    const strato = READING_PAPERS.findIndex((paper) => paper.id === "strato");
    expect(screen.getByTestId("paper-indicator")).toHaveStyle({
      transform: [{ translateX: strato * (swatch + 12) }],
    });
  });
});
