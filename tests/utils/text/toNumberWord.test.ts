import { toNumberWord } from "@/utils/text/toNumberWord";

describe("toNumberWord", () => {
  it("spells out one", () => {
    expect(toNumberWord(1)).toBe("One");
  });

  it("spells out ten", () => {
    expect(toNumberWord(10)).toBe("Ten");
  });

  it("spells out twenty, the last it spells", () => {
    expect(toNumberWord(20)).toBe("Twenty");
  });

  it("writes a number past twenty as digits", () => {
    expect(toNumberWord(21)).toBe("21");
  });

  it("writes zero, a fraction, or a negative as digits", () => {
    expect([toNumberWord(0), toNumberWord(2.5), toNumberWord(-3)]).toEqual(["0", "2.5", "-3"]);
  });
});
