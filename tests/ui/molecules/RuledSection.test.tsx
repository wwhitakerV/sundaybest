import { fireEvent, render, screen } from "@tests/helpers/render";

import { RuledSection } from "@/ui/molecules/RuledSection";
import { SFProBody } from "@/ui/typography/SFProBody";

describe("RuledSection", () => {
  it("heads what it holds with its name, under a rule", async () => {
    await render(
      <RuledSection testID="section" title="THE PASSAGE">
        <SFProBody>Romans 8:18–25</SFProBody>
      </RuledSection>,
    );

    expect(screen.getByRole("header", { name: "THE PASSAGE" })).toBeOnTheScreen();
    expect(screen.getByTestId("section-rule")).toBeOnTheScreen();
    expect(screen.getByText("Romans 8:18–25")).toBeOnTheScreen();
  });

  it("tells where its heading and what it holds are laid out", async () => {
    const onHeadLayout = jest.fn();
    const onBodyLayout = jest.fn();
    await render(
      <RuledSection
        testID="section"
        title="QUICK CHECK"
        onHeadLayout={onHeadLayout}
        onBodyLayout={onBodyLayout}
      >
        <SFProBody>Eight of ten</SFProBody>
      </RuledSection>,
    );
    const head = { nativeEvent: { layout: { x: 0, y: 13, width: 300, height: 16 } } };
    const body = { nativeEvent: { layout: { x: 0, y: 41, width: 300, height: 900 } } };

    await fireEvent(screen.getByTestId("section-head"), "layout", head);
    await fireEvent(screen.getByTestId("section-body"), "layout", body);

    expect(onHeadLayout).toHaveBeenCalledWith(head);
    expect(onBodyLayout).toHaveBeenCalledWith(body);
  });
});
