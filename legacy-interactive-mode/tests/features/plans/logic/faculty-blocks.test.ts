import { facultyBlocks } from "@/features/plans/logic/faculty-blocks";

const entry = {
  faculty: "see" as const,
  pointId: "p1",
  transition: null,
  question: "What do you see?",
  answer: "The sermon teaches this.",
  reflection: null,
  commitment: null,
  stage: null,
};

describe("facultyBlocks", () => {
  it("reads a plan from before the stages as three blocks", () => {
    const blocks = facultyBlocks({
      ...entry,
      reflection: "Sit with that.",
      commitment: "Do this.",
    });
    expect(blocks).toEqual([
      ["What do you see?"],
      ["The sermon teaches this."],
      ["Sit with that.", "Do this."],
    ]);
  });

  it("leaves out the last block when a stage has nothing for it", () => {
    expect(facultyBlocks(entry)).toEqual([["What do you see?"], ["The sermon teaches this."]]);
  });

  it("keeps a reflection when there's no commitment", () => {
    expect(facultyBlocks({ ...entry, reflection: "Sit with that." })[2]).toEqual([
      "Sit with that.",
    ]);
  });

  it("leaves out the teaching block on a stage that goes straight to its question", () => {
    expect(facultyBlocks({ ...entry, answer: null })).toEqual([["What do you see?"]]);
  });
});
