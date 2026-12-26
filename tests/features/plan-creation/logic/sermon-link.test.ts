import {
  checkSermonLink,
  isLinkArrival,
  looksLikeLink,
} from "@/features/plan-creation/logic/sermon-link";

describe("checkSermonLink", () => {
  it("accepts a full link, trimmed", () => {
    expect(checkSermonLink("  https://youtube.com/watch?v=Qm81xRz4 ")).toEqual({
      valid: true,
      url: "https://youtube.com/watch?v=Qm81xRz4",
    });
  });

  it("adds https:// to a link pasted without it", () => {
    expect(checkSermonLink("youtu.be/Qm81xRz4")).toEqual({
      valid: true,
      url: "https://youtu.be/Qm81xRz4",
    });
  });

  it("asks for a link when there's nothing there", () => {
    expect(checkSermonLink("   ")).toEqual({
      valid: false,
      message: "Paste a link to a sermon video.",
    });
  });

  it("turns away text that isn't a link", () => {
    expect(checkSermonLink("last sunday's sermon").valid).toBe(false);
    expect(checkSermonLink("https://localhost/video").valid).toBe(false);
  });
});

describe("looksLikeLink", () => {
  it("takes a web address as a link", () => {
    expect(looksLikeLink(" https://www.youtube.com/watch?v=Qm81xRz4 ")).toBe(true);
  });

  it("takes an address pasted without https:// as a link", () => {
    expect(looksLikeLink("youtu.be/Qm81xRz4")).toBe(true);
  });

  it("takes words as a search", () => {
    expect(looksLikeLink("tim keller grace")).toBe(false);
  });

  it("takes a verse with a dot in it as a search", () => {
    expect(looksLikeLink("john3.16")).toBe(false);
  });
});

describe("isLinkArrival", () => {
  const LINK = "https://youtube.com/watch?v=Qm81xRz4";

  it("is a link pasted into an empty field, or over words", () => {
    expect(isLinkArrival("", LINK)).toBe(true);
    expect(isLinkArrival("grace", LINK)).toBe(true);
  });

  it("is a link pasted over another, shorter or longer", () => {
    expect(isLinkArrival(LINK, "https://youtu.be/vNoO3YQA")).toBe(true);
    expect(isLinkArrival("https://youtu.be/vNoO3YQA", LINK)).toBe(true);
  });

  it("isn't a link typed a character at a time", () => {
    for (let length = 1; length <= LINK.length; length += 1) {
      expect(isLinkArrival(LINK.slice(0, length - 1), LINK.slice(0, length))).toBe(false);
    }
  });

  it("isn't a link having some of it deleted, from its end or its middle", () => {
    expect(isLinkArrival(LINK, LINK.slice(0, -1))).toBe(false);
    expect(isLinkArrival(LINK, LINK.slice(0, -6))).toBe(false);
    expect(isLinkArrival(LINK, LINK.replace("Qm81", "Qm1"))).toBe(false);
  });

  it("isn't words pasted to search", () => {
    expect(isLinkArrival("", "tim keller grace")).toBe(false);
  });
});
