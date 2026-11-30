import { describeEmptyLibrary } from "@/features/plans/logic/plan-filters";

describe("describeEmptyLibrary", () => {
  it.each([
    [
      "In progress" as const,
      { title: "Nothing in progress", message: "Start a plan and it will show here." },
    ],
    [
      "Done" as const,
      { title: "No finished plans yet", message: "Plans you finish will show here." },
    ],
  ])("words %s with nothing in it", (filter, words) => {
    expect(describeEmptyLibrary(filter)).toEqual(words);
  });

  it("words a library with no plans at all, when no filter is picked", () => {
    expect(describeEmptyLibrary(null)).toEqual({
      title: "No plans yet",
      message: "Add a sermon and your first plan will show here.",
    });
  });
});
