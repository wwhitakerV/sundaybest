import { toChapterReference } from "@/utils/text/toChapterReference";

describe("toChapterReference", () => {
  it("drops the verses, keeping the book and chapter", () => {
    expect(toChapterReference("Genesis 16:13")).toBe("Genesis 16");
  });

  it("keeps a numbered book whole", () => {
    expect(toChapterReference("1 John 4:7-8")).toBe("1 John 4");
  });

  it("keeps a reference that's already a chapter as it is", () => {
    expect(toChapterReference("Psalm 139")).toBe("Psalm 139");
  });

  it("drops a range across verses and a list after the chapter", () => {
    expect(toChapterReference("Psalm 139:1-4, 13")).toBe("Psalm 139");
  });

  it("trims round the reference", () => {
    expect(toChapterReference("  Romans 8:28 ")).toBe("Romans 8");
  });

  it("keeps a reference with no chapter as it is", () => {
    expect(toChapterReference("Jude")).toBe("Jude");
  });
});
