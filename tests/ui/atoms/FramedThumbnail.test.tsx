import { render, screen } from "@tests/helpers/render";

import { lightTheme } from "@/theme/tokens";
import { FramedThumbnail } from "@/ui/atoms/FramedThumbnail";

describe("FramedThumbnail", () => {
  it("rings a tappable artwork thinly, in a light edge, with room inside", async () => {
    await render(<FramedThumbnail testID="art" uri={null} width={96} look="tappable" />);
    expect(screen.getByTestId("art")).toHaveStyle({
      borderWidth: 1,
      borderColor: lightTheme.colors.border,
      padding: 4,
    });
  });

  it("rings the one picked in black", async () => {
    await render(<FramedThumbnail testID="art" uri={null} width={92} look="picked" />);
    expect(screen.getByTestId("art")).toHaveStyle({
      borderWidth: 2,
      borderColor: lightTheme.colors.text,
    });
  });

  it("keeps the room for a ring round one not picked, so nothing moves", async () => {
    await render(<FramedThumbnail testID="art" uri={null} width={92} look="unpicked" />);
    expect(screen.getByTestId("art")).toHaveStyle({ borderWidth: 2, borderColor: "transparent" });
  });

  it("follows the artwork's curve with its ring, its gap and edge outside it", async () => {
    await render(<FramedThumbnail testID="art" uri={null} width={96} look="tappable" />);
    expect(screen.getByTestId("art")).toHaveStyle({ borderRadius: 10 + 4 + 1 });
  });

  it("rounds small artwork less, so a folio's picture reads as a picture", async () => {
    await render(<FramedThumbnail testID="art" uri={null} width={56} look="unpicked" />);
    // A 4pt corner, its 2pt room and 2pt edge outside it.
    expect(screen.getByTestId("art")).toHaveStyle({ borderRadius: 4 + 2 + 2 });
  });
});
