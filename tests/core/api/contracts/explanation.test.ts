import { EXPLANATION_MAX, explanationSchema } from "@/core/api/contracts";

describe("explanationSchema", () => {
  it("keeps a reason as it is", () => {
    expect(explanationSchema.parse("Peace comes by faith.")).toBe("Peace comes by faith.");
  });

  it("keeps a reason at the longest a plan writes", () => {
    const longest = "a".repeat(EXPLANATION_MAX);
    expect(explanationSchema.parse(longest)).toBe(longest);
  });

  it("reads a reason longer than any plan writes as none, so the rest still shows", () => {
    expect(explanationSchema.parse("a".repeat(EXPLANATION_MAX + 1))).toBeNull();
  });

  it("takes no reason", () => {
    expect(explanationSchema.parse(null)).toBeNull();
  });

  it("rejects a reason that isn't words", () => {
    expect(explanationSchema.safeParse(42).success).toBe(false);
  });
});
