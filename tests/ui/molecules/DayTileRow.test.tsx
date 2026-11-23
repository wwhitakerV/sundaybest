import { fireEvent, render, screen } from "@tests/helpers/render";

import type { DayTileLook } from "@/ui/molecules/DayTile";
import { DayTileRow } from "@/ui/molecules/DayTileRow";

const look = (number: number): DayTileLook => ({
  number,
  date: null,
  mark: null,
  today: false,
  filled: true,
  accessibilityLabel: `Day ${number}`,
});

const tiles = [1, 2, 3].map((number) => ({
  key: String(number),
  look: look(number),
  testID: `day-${number}`,
}));

describe("DayTileRow", () => {
  it("sets each day as a tile", () => {
    render(
      <DayTileRow testID="days" tiles={tiles} selected="2" onSelect={jest.fn()} width={345} />,
    );

    expect(screen.getByTestId("day-1")).toBeOnTheScreen();
    expect(screen.getByTestId("day-3")).toBeOnTheScreen();
  });

  it("tells VoiceOver which day is picked", () => {
    render(
      <DayTileRow testID="days" tiles={tiles} selected="2" onSelect={jest.fn()} width={345} />,
    );

    expect(screen.getByTestId("day-2")).toBeSelected();
    expect(screen.getByTestId("day-1")).not.toBeSelected();
  });

  it("outlines the day picked in black", () => {
    render(
      <DayTileRow testID="days" tiles={tiles} selected="2" onSelect={jest.fn()} width={345} />,
    );

    expect(screen.getByTestId("days-outline")).toHaveStyle({ borderWidth: 2 });
  });

  it("never draws a tile wider than its own width, however few days there are", () => {
    render(
      <DayTileRow testID="days" tiles={tiles} selected="2" onSelect={jest.fn()} width={345} />,
    );

    expect(screen.getByTestId("days-outline")).toHaveStyle({ width: 58 });
  });

  it("picks a day when it's tapped", () => {
    const onSelect = jest.fn();
    render(<DayTileRow testID="days" tiles={tiles} selected="2" onSelect={onSelect} width={345} />);

    fireEvent.press(screen.getByTestId("day-3"));

    expect(onSelect).toHaveBeenCalledWith("3");
  });
});
