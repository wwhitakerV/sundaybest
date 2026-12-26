import { normalizeSearch } from "@/utils/search/normalizeSearch";

describe("normalizeSearch", () => {
  it("lowers the case and closes up the spaces", () => {
    expect(normalizeSearch("  Tim   KELLER ")).toBe("tim keller");
  });
});
