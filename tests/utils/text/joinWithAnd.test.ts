import { joinWithAnd } from "@/utils/text/joinWithAnd";

describe("joinWithAnd", () => {
  it("gives one word as it is", () => {
    expect(joinWithAnd(["Pray"])).toBe("Pray");
  });

  it("joins two with and", () => {
    expect(joinWithAnd(["Devotion", "Scripture"])).toBe("Devotion and Scripture");
  });

  it("joins three with commas, and before the last", () => {
    expect(joinWithAnd(["Devotion", "Scripture", "Pray"])).toBe("Devotion, Scripture and Pray");
  });

  it("gives nothing for no words", () => {
    expect(joinWithAnd([])).toBe("");
  });
});
