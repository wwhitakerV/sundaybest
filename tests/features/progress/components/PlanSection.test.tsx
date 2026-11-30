import { render, screen } from "@tests/helpers/render";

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
});
