import { fireEvent, render, screen } from "@tests/helpers/render";
import type * as Lucide from "lucide-react-native";
import type * as ReactNative from "react-native";

import { StoryButton } from "@/features/progress/components/StoryButton";

// Play stands in as a marker, so the test can find it.
jest.mock("lucide-react-native", () => {
  const { View } = jest.requireActual<typeof ReactNative>("react-native");
  return {
    ...jest.requireActual<typeof Lucide>("lucide-react-native"),
    Play: () => <View testID="play-icon" />,
  };
});

const PLACE = { x: 24, y: 600, width: 342, height: 22 };

describe("StoryButton", () => {
  it("sits on its room's place, centred on it", async () => {
    await render(<StoryButton place={PLACE} onExplore={jest.fn()} />);

    expect(screen.getByTestId("progress-story-layer")).toHaveStyle({
      position: "absolute",
      top: 600,
      left: 24,
      width: 342,
      height: 22,
      alignItems: "center",
      justifyContent: "center",
    });
  });

  it("names the way in Your story, led by Play: it's something to watch", async () => {
    await render(<StoryButton place={PLACE} onExplore={jest.fn()} />);

    const story = screen.getByTestId("progress-plan-explore");
    expect(story).toHaveTextContent("Your story");
    expect(story).toContainElement(screen.getByTestId("play-icon"));
  });

  it("opens What you covered", async () => {
    const onExplore = jest.fn();
    await render(<StoryButton place={PLACE} onExplore={onExplore} />);

    await fireEvent.press(screen.getByTestId("progress-plan-explore"));

    expect(onExplore).toHaveBeenCalled();
  });
});
