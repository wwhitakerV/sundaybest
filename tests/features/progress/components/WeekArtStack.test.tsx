import { render } from "@tests/helpers/render";
import { hostsOfType } from "@tests/helpers/host-elements";

import { WeekArtStack } from "@/features/progress/components/WeekArtStack";

/** expo-image's native view, as it's drawn. */
const EXPO_IMAGE = "ViewManagerAdapter_ExpoImage";
const FIRST = "https://images.example.com/first.jpg";
const SECOND = "https://images.example.com/second.jpg";

describe("WeekArtStack", () => {
  it("keys each image to its artwork, so a reused row never shows the last row's", async () => {
    await render(
      <WeekArtStack
        art={[
          { source: FIRST, colors: [] },
          { source: SECOND, colors: [] },
        ]}
      />,
    );

    expect(hostsOfType(EXPO_IMAGE).map((image): unknown => image.props.recyclingKey)).toEqual(
      // Drawn newest on top: the last given first.
      [SECOND, FIRST],
    );
  });
});
