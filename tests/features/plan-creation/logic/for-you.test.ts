import type { SermonSearchResult } from "@/features/plan-creation/data/search-sermons";
import { forYou } from "@/features/plan-creation/logic/for-you";

function sermon(id: string, title: string, church: string | null): SermonSearchResult {
  return {
    id,
    url: `https://www.youtube.com/watch?v=${id}`,
    sermon: {
      title,
      church,
      thumbnailUrl: null,
      thumbnailColors: [],
      durationSeconds: null,
      publishedOn: null,
      transcriptStatus: "available",
    },
  };
}

const library = [
  sermon("a", "Grace for the weary", "Grace Church"),
  sermon("b", "Anxiety and the cross", "Hope City"),
  sermon("c", "The prodigal son", "Hope City"),
  sermon("d", "Gracefully aging", "Elsewhere"),
  sermon("e", "Marriage", null),
];
const ids = (list: readonly SermonSearchResult[]) => list.map((item) => item.id);

describe("forYou", () => {
  it("offers sermons from the churches of the reader's plans", () => {
    expect(ids(forYou({ library, churches: ["hope city"], searches: [], usedIds: [] }))).toEqual([
      "b",
      "c",
    ]);
  });

  it("offers sermons a recent search names in whole words, after the churches'", () => {
    expect(
      ids(forYou({ library, churches: ["Hope City"], searches: ["Grace"], usedIds: [] })),
    ).toEqual(["b", "c", "a"]);
  });

  it("leaves out the sermons the reader has already used", () => {
    expect(ids(forYou({ library, churches: ["Hope City"], searches: [], usedIds: ["b"] }))).toEqual(
      ["c"],
    );
  });

  it("has nothing for a reader with no plans or searches", () => {
    expect(forYou({ library, churches: [], searches: [], usedIds: [] })).toEqual([]);
  });

  it("offers a sermon its church and a search both name once", () => {
    expect(
      ids(forYou({ library, churches: ["Hope City"], searches: ["anxiety"], usedIds: [] })),
    ).toEqual(["b", "c"]);
  });
});
