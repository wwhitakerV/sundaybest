import { fireEvent, render, screen } from "@tests/helpers/render";

import { ExploreFoot } from "@/features/progress/components/ExploreFoot";

// Where it sits on the screen: measured by the phone, so said here.
jest.mock("@/features/progress/components/measure-place", () => ({
  measurePlace: (_view: unknown, told: (place: object) => void) =>
    told({ x: 24, y: 600, width: 342, height: 22 }),
}));

describe("ExploreFoot", () => {
  it("keeps the room a line of text takes, unseen and unread, so the planet above never changes size", async () => {
    await render(<ExploreFoot onPlace={jest.fn()} />);

    const room = screen.getByTestId("progress-plan-explore-room", { includeHiddenElements: true });
    expect(room).toHaveStyle({ opacity: 0 });
    expect(room).toHaveProp("accessibilityElementsHidden", true);
  });

  it("sits 2pt into the air under the planet's room", async () => {
    await render(<ExploreFoot onPlace={jest.fn()} />);

    expect(screen.getByTestId("progress-plan-explore-foot")).toHaveStyle({ marginTop: -2 });
  });

  it("says where it sits once laid out, for Your story to be drawn there", async () => {
    const onPlace = jest.fn();
    await render(<ExploreFoot onPlace={onPlace} />);

    await fireEvent(screen.getByTestId("progress-plan-explore-foot"), "layout", {
      nativeEvent: { layout: { width: 390, height: 22 } },
    });

    expect(onPlace).toHaveBeenCalledWith({ x: 24, y: 600, width: 342, height: 22 });
  });
});
