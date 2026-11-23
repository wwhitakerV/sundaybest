import { clausesOf, paginate, sentencesOf } from "@/features/formation/logic/faculty-pages";

/** Lines as if every 30 characters made a line. */
const linesByLength = (text: string) => Math.ceil(text.length / 30);

const wordsBack = (pages: readonly (readonly string[])[]) => pages.flat().join(" ");

describe("sentencesOf", () => {
  it("splits at sentence endings", () => {
    expect(sentencesOf("Grace comes first. Obedience follows! Do you see it? Yes.")).toEqual([
      "Grace comes first.",
      "Obedience follows!",
      "Do you see it?",
      "Yes.",
    ]);
  });

  it("never breaks inside a Scripture reference", () => {
    expect(sentencesOf("Paul says it in 1 Cor. 13:4 plainly. Read it.")).toEqual([
      "Paul says it in 1 Cor. 13:4 plainly.",
      "Read it.",
    ]);
    expect(sentencesOf("Look at Rom. 8. Then rest.")).toEqual(["Look at Rom. 8.", "Then rest."]);
    expect(sentencesOf("See v. 12 again. And vv. 13 to 14.")).toEqual([
      "See v. 12 again.",
      "And vv. 13 to 14.",
    ]);
  });

  it("never breaks after a title", () => {
    expect(sentencesOf("St. Paul and Dr. Luke wrote. They knew.")).toEqual([
      "St. Paul and Dr. Luke wrote.",
      "They knew.",
    ]);
  });

  it("keeps a closing quotation mark with its sentence", () => {
    expect(sentencesOf('He said, "Follow me." They did.')).toEqual([
      'He said, "Follow me."',
      "They did.",
    ]);
  });

  it("gives back text with no ending whole", () => {
    expect(sentencesOf("No ending here")).toEqual(["No ending here"]);
  });
});

describe("clausesOf", () => {
  it("breaks after commas and semicolons, keeping them", () => {
    expect(clausesOf("First this, then that; and so on")).toEqual([
      "First this,",
      "then that;",
      "and so on",
    ]);
  });
});

describe("paginate", () => {
  it("waits for what hasn't been measured, and has no pages yet", () => {
    const result = paginate([["Grace is first."]], 10, () => undefined);
    expect(result.pages).toBeNull();
    expect(result.needed).toEqual(["Grace is first."]);
  });

  it("keeps a block that fits as one page, parts as its paragraphs", () => {
    const result = paginate([["Now look closer.", "What do you see?"]], 10, linesByLength);
    expect(result.pages).toEqual([["Now look closer.", "What do you see?"]]);
    expect(result.needed).toEqual([]);
  });

  it("gives each block its own page", () => {
    const { pages } = paginate([["One."], ["Two."]], 10, linesByLength);
    expect(pages).toEqual([["One."], ["Two."]]);
  });

  it("splits a block too long for the page at its sentences, in the fewest pages", () => {
    const long = Array.from({ length: 6 }, (_, i) => `Sentence ${i} runs to about two lines long here.`);
    const { pages } = paginate([[long.join(" ")]], 5, linesByLength);
    expect(pages).toHaveLength(3);
    expect(wordsBack(pages!)).toBe(long.join(" "));
  });

  it("groups as evenly as it can, never leaving a short one alone at the end", () => {
    const a = "A".repeat(90) + ".";
    const b = "B".repeat(30) + ".";
    const c = "C".repeat(30) + ".";
    const d = "D".repeat(30) + ".";
    // 4, 2, 2, 2 lines with room for 6: the even way is 4 + 2, then 2 + 2.
    const { pages } = paginate([[[a, b, c, d].join(" ")]], 6, linesByLength);
    expect(pages).toEqual([[`${a} ${b}`], [`${c} ${d}`]]);
  });

  it("breaks one sentence too long at its clauses", () => {
    const clause = "this clause runs on for quite a while here,";
    const sentence = `${clause} ${clause} ${clause} ${clause} and it ends.`;
    const { pages } = paginate([[sentence]], 3, linesByLength);
    expect(pages!.length).toBeGreaterThan(1);
    expect(wordsBack(pages!)).toBe(sentence);
  });

  it("breaks at words as a last resort, losing none", () => {
    const words = Array.from({ length: 60 }, (_, i) => `word${i}`).join(" ");
    const { pages } = paginate([[words]], 3, linesByLength);
    expect(pages!.length).toBeGreaterThan(1);
    for (const page of pages!) {
      expect(linesByLength(page.join(" "))).toBeLessThanOrEqual(3);
    }
    expect(wordsBack(pages!)).toBe(words);
  });

  it("always gives back exactly the original words", () => {
    const blocks = [
      ["Now look closer.", 'What does 1 Cor. 13:4 say about "love"? Read v. 5 too.'],
      ["Paul, in Rom. 8, says this; he means it. St. Paul knew! So did Dr. Luke, and he wrote it down. ".repeat(4).trim()],
    ];
    for (const room of [2, 3, 5, 8, 40]) {
      const { pages } = paginate(blocks, room, linesByLength);
      expect(wordsBack(pages!)).toBe(blocks.flat().join(" "));
    }
  });
});
