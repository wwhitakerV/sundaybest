import { describeSermonFolio } from "@/features/plan-creation/logic/sermon-folio";

describe("describeSermonFolio", () => {
  it("names the church and how long it runs, in capitals", () => {
    expect(describeSermonFolio({ church: "Grace Church", durationSeconds: 2_538 })).toBe(
      "GRACE CHURCH · 42 MIN",
    );
  });

  it("leaves out what isn't known", () => {
    expect(describeSermonFolio({ church: null, durationSeconds: 2_538 })).toBe("42 MIN");
    expect(describeSermonFolio({ church: "Grace Church", durationSeconds: null })).toBe(
      "GRACE CHURCH",
    );
    expect(describeSermonFolio({ church: null, durationSeconds: null })).toBe("");
  });

  it("never says a sermon runs no time at all", () => {
    expect(describeSermonFolio({ church: null, durationSeconds: 12 })).toBe("1 MIN");
  });
});
