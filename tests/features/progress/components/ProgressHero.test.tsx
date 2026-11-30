import { render, screen } from "@tests/helpers/render";

import { ProgressHero } from "@/features/progress/components/ProgressHero";

describe("ProgressHero", () => {
  it("shows the Bible, named for VoiceOver, with its caption under it", async () => {
    await render(
      <ProgressHero
        testID="hero"
        marks={new Map()}
        caption="14 REFLECTIONS · ON THIS PHONE"
        accessibilityLabel="Your reflections across the Bible"
      />,
    );

    expect(screen.getByLabelText("Your reflections across the Bible")).toBeOnTheScreen();
    expect(screen.getByTestId("hero-caption")).toHaveTextContent("14 REFLECTIONS · ON THIS PHONE");
  });

  it("leaves the caption out when there's nothing to say", async () => {
    await render(
      <ProgressHero testID="hero" marks={new Map()} caption={null} accessibilityLabel="Bible" />,
    );

    expect(screen.queryByTestId("hero-caption")).toBeNull();
  });
});
