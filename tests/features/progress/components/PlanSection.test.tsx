import { fireEvent, render, screen } from "@tests/helpers/render";

import { PlanSection } from "@/features/progress/components/PlanSection";
import { SFProBody } from "@/ui/typography/SFProBody";

describe("PlanSection", () => {
  it("heads its rows with the plan, keeping them in order", async () => {
    await render(
      <PlanSection testID="section" title="Peace with God" thumbnailUrl={null}>
        {[
          <SFProBody key="a" testID="row-a">
            First
          </SFProBody>,
          <SFProBody key="b" testID="row-b">
            Second
          </SFProBody>,
        ]}
      </PlanSection>,
    );

    expect(screen.getByTestId("section-folio")).toHaveTextContent("Peace with God");
    expect(screen.getAllByTestId(/^row-/).map((row) => row.props.testID as string)).toEqual([
      "row-a",
      "row-b",
    ]);
  });

  it("tells where it, and its heading in it, are laid out", async () => {
    const onLayout = jest.fn();
    const onHeadLayout = jest.fn();
    await render(
      <PlanSection
        testID="section"
        title="Peace with God"
        thumbnailUrl={null}
        onLayout={onLayout}
        onHeadLayout={onHeadLayout}
      >
        {[<SFProBody key="a">First</SFProBody>]}
      </PlanSection>,
    );
    const at = (y: number, height: number) => ({
      nativeEvent: { layout: { x: 0, y, width: 300, height } },
    });

    await fireEvent(screen.getByTestId("section"), "layout", at(224, 400));
    await fireEvent(screen.getByTestId("section-head"), "layout", at(13, 32));

    expect(onLayout).toHaveBeenCalledWith(at(224, 400));
    expect(onHeadLayout).toHaveBeenCalledWith(at(13, 32));
  });
});
