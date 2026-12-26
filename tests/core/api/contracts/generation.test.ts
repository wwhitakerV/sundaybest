import { getPlanGenerationResponseSchema } from "@/core/api/contracts";
import { aGeneration } from "@tests/factories/api";

describe("getPlanGenerationResponseSchema", () => {
  it("reads a build failed because plan-making is paused on this device", () => {
    const generation = aGeneration({
      status: "failed",
      error: { code: "paused", message: "Plan-making is paused on this device." },
    });
    expect(getPlanGenerationResponseSchema.parse({ generation }).generation.error?.code).toBe(
      "paused",
    );
  });
});
