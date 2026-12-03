import { render, screen } from "@tests/helpers/render";

import { ProgressHero } from "@/features/progress/components/ProgressHero";

describe("ProgressHero", () => {
  it("shows the Bible, named for VoiceOver, with its caption under it", async () => {
    await render(
      <ProgressHero
        testID="hero"
        marks={new Map()}
        caption="14 reflections · on this phone"
        accessibilityLabel="Your reflections across the Bible"
      />,
    );

    expect(screen.getByLabelText("Your reflections across the Bible")).toBeOnTheScreen();
    expect(screen.getByTestId("hero-caption")).toHaveTextContent("14 reflections · on this phone");
  });

  it("leaves the caption out when there's nothing to say", async () => {
    await render(
      <ProgressHero testID="hero" marks={new Map()} caption={null} accessibilityLabel="Bible" />,
    );

    expect(screen.queryByTestId("hero-caption")).toBeNull();
  });

  it("says how to read the picture, in one line over it", async () => {
    await render(
      <ProgressHero
        testID="hero"
        description="The Bible passages you've studied."
        caption={null}
        accessibilityLabel="Bible"
      />,
    );

    expect(screen.getByTestId("hero-description")).toHaveTextContent(
      "The Bible passages you've studied.",
    );
  });

  it("sets its facts as written, never shouted in capitals", async () => {
    await render(
      <ProgressHero
        testID="hero"
        caption="14 reflections · on this phone"
        accessibilityLabel="Bible"
      />,
    );

    expect(screen.getByTestId("hero-caption")).not.toHaveStyle({ textTransform: "uppercase" });
  });

  it("says what the page is at body size", async () => {
    await render(
      <ProgressHero
        testID="hero"
        description="Your reflections."
        caption={null}
        accessibilityLabel="Bible"
      />,
    );

    expect(screen.getByTestId("hero-description")).toHaveStyle({ fontSize: 17 });
  });
});
