import { describeNextFaculty } from "@/features/plans/logic/next-step";
import { aPlan } from "@tests/factories/api-plans";

describe("describeNextFaculty", () => {
  it("leads with the day's first faculty and its question", () => {
    const day = aPlan({ interactive: true, lengthDays: 2, completedDays: 1 }).days[1]!;
    expect(describeNextFaculty(day)).toEqual({
      lead: "See",
      now: true,
      text: "Day 2: what does see ask?",
      quoted: false,
    });
  });

  it("says nothing for a day without faculties", () => {
    expect(describeNextFaculty(aPlan().days[0]!)).toBeNull();
  });
});
