import { getBoardMenuItems } from "@/features/plans/logic/more-menu";

describe("getBoardMenuItems", () => {
  it("offers About this plan, then the plan as text, ahead of the rest", () => {
    expect(getBoardMenuItems()).toEqual([
      { key: "about", label: "About this plan" },
      { key: "text", label: "The plan as text" },
    ]);
  });
});
