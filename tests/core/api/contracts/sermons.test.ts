import { discoverSermonsResponseSchema, sermonSummarySchema } from "@/core/api/contracts";
import { aSermon } from "@tests/factories/api";

describe("sermonSummarySchema", () => {
  it("keeps the series and part a sermon's title names", () => {
    const sermon = sermonSummarySchema.parse({ ...aSermon(), series: "Unshakable", part: "Part 2" });
    expect([sermon.series, sermon.part]).toEqual(["Unshakable", "Part 2"]);
  });

  it("reads a sermon saved before series were kept as from none", () => {
    const { series: _series, part: _part, ...saved } = aSermon();
    const sermon = sermonSummarySchema.parse(saved);
    expect([sermon.series, sermon.part]).toEqual([null, null]);
  });
});

describe("discoverSermonsResponseSchema", () => {
  it("reads what others are searching, the gallery, and its most built sermons", () => {
    const sermon = aSermon();
    const discovery = discoverSermonsResponseSchema.parse({
      trending: ["Tim Keller", "Anxiety"],
      popular: [sermon.id],
      sermons: [sermon],
    });
    expect(discovery.trending).toEqual(["Tim Keller", "Anxiety"]);
    expect(discovery.popular).toEqual([sermon.id]);
    expect(discovery.sermons).toHaveLength(1);
  });

  it("turns down more trending terms than New Plan shows", () => {
    expect(() =>
      discoverSermonsResponseSchema.parse({
        trending: ["a", "b", "c", "d", "e", "f", "g"],
        popular: [],
        sermons: [],
      }),
    ).toThrow();
  });

  it("turns down a landing without its gallery", () => {
    expect(() => discoverSermonsResponseSchema.parse({ trending: [], popular: [] })).toThrow();
  });
});
