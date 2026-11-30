import { render, screen } from "@tests/helpers/render";

import { PlanFolio } from "@/features/progress/components/PlanFolio";

describe("PlanFolio", () => {
  it("names the plan beside its artwork", async () => {
    await render(
      <PlanFolio testID="folio" title="Peace with God" thumbnailUrl={null} width={56} />,
    );

    expect(screen.getByTestId("folio")).toHaveTextContent("Peace with God");
    expect(screen.getByTestId("folio-artwork")).toBeOnTheScreen();
  });
});
