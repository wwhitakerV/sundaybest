import { rememberSearch } from "@/features/plan-creation/logic/recent-searches";

describe("rememberSearch", () => {
  it("puts the newest search first", () => {
    expect(rememberSearch(["grace"], "tim keller")).toEqual(["tim keller", "grace"]);
  });

  it("keeps a search once, moved to the front, however it was cased or spaced", () => {
    expect(rememberSearch(["grace", "Tim Keller"], "  tim   keller ")).toEqual([
      "tim keller",
      "grace",
    ]);
  });

  it("keeps a search as it was typed, its spaces tidied", () => {
    expect(rememberSearch([], "  Tim   Keller ")).toEqual(["Tim Keller"]);
  });

  it("keeps the five latest", () => {
    expect(rememberSearch(["a1", "b2", "c3", "d4", "e5"], "f6")).toEqual([
      "f6",
      "a1",
      "b2",
      "c3",
      "d4",
    ]);
  });

  it("never keeps words too short to have been searched", () => {
    const recent = ["grace"];
    expect(rememberSearch(recent, " a ")).toBe(recent);
  });

  it("never keeps a link: it was pasted, not searched", () => {
    const recent = ["grace"];
    expect(rememberSearch(recent, "https://youtu.be/abc")).toBe(recent);
  });
});
