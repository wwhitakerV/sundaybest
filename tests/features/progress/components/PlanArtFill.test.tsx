import { render } from "@tests/helpers/render";
import { hostsOfType } from "@tests/helpers/host-elements";

import { PlanArtFill } from "@/features/progress/components/PlanArtFill";

/** expo-image's native view, as it's drawn. */
const EXPO_IMAGE = "ViewManagerAdapter_ExpoImage";
const ART = "https://images.example.com/sermon.jpg";

describe("PlanArtFill", () => {
  it("keys its image to the artwork, so a reused row never shows the last row's", async () => {
    await render(<PlanArtFill art={{ source: ART, colors: [] }} />);

    expect(hostsOfType(EXPO_IMAGE)[0]?.props.recyclingKey).toBe(ART);
  });
});
