import { fireEvent, render, screen } from "@tests/helpers/render";
import type * as Lucide from "lucide-react-native";
import type * as ReactNative from "react-native";

import { ExploreFoot } from "@/features/progress/components/ExploreFoot";

// Play stands in as a marker, so the test can find it.
jest.mock("lucide-react-native", () => {
  const { View } = jest.requireActual<typeof ReactNative>("react-native");
  return {
    ...jest.requireActual<typeof Lucide>("lucide-react-native"),
    Play: () => <View testID="play-icon" />,
  };
});

describe("ExploreFoot", () => {
  it("keeps the room a line of text takes, unseen and unread, so the planet above never changes size", async () => {
    await render(<ExploreFoot onExplore={jest.fn()} />);

    const room = screen.getByTestId("progress-plan-explore-room", { includeHiddenElements: true });
    expect(room).toHaveStyle({ opacity: 0 });
    expect(room).toHaveProp("accessibilityElementsHidden", true);
  });

  it("floats its button centred over that room, taking none of the page's", async () => {
    await render(<ExploreFoot onExplore={jest.fn()} />);

    expect(screen.getByTestId("progress-plan-explore-holder")).toHaveStyle({
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      alignItems: "center",
      justifyContent: "center",
    });
  });

  it("opens What you covered", async () => {
    const onExplore = jest.fn();
    await render(<ExploreFoot onExplore={onExplore} />);

    await fireEvent.press(screen.getByTestId("progress-plan-explore"));

    expect(onExplore).toHaveBeenCalled();
  });

  it("names the way in Your story", async () => {
    await render(<ExploreFoot onExplore={jest.fn()} />);

    expect(screen.getByTestId("progress-plan-explore")).toHaveTextContent("Your story");
  });

  it("sits 2pt into the air under the planet's room", async () => {
    await render(<ExploreFoot onExplore={jest.fn()} />);

    expect(screen.getByTestId("progress-plan-explore-foot")).toHaveStyle({ marginTop: -2 });
  });

  it("leads Your story with Play: it's something to watch", async () => {
    await render(<ExploreFoot onExplore={jest.fn()} />);

    expect(screen.getByTestId("progress-plan-explore")).toContainElement(
      screen.getByTestId("play-icon"),
    );
  });
});
