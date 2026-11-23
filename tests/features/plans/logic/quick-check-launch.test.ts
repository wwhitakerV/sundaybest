import { describeQuickCheckLaunch } from "@/features/plans/logic/quick-check-launch";

describe("describeQuickCheckLaunch", () => {
  const breakdown = {
    sermon: 6,
    scripture: 4,
    finishTheVerse: 2,
    scriptureReferences: ["Genesis 16:13", "Genesis 16:7-8", "Psalm 139:7"],
  };
  const done = { dayNumber: 1, questionCount: 10, breakdown, stepsLeft: [] };

  it("congratulates the day once its study is done", () => {
    expect(describeQuickCheckLaunch(done).status).toEqual({
      unlocked: true,
      text: "Day 1 complete",
    });
  });

  it("names the one step left before it unlocks", () => {
    expect(describeQuickCheckLaunch({ ...done, stepsLeft: ["Pray"] }).status).toEqual({
      unlocked: false,
      text: "Finish Pray to unlock",
    });
  });

  it("asks for the day's study when more than one step is left", () => {
    expect(describeQuickCheckLaunch({ ...done, stepsLeft: ["Reflect", "Pray"] }).status.text).toBe(
      "Finish today's study to unlock",
    );
  });

  it("titles it by its questions and minutes, in words", () => {
    expect(describeQuickCheckLaunch(done).title).toEqual(["Ten questions.", "Three minutes."]);
  });

  it("titles a single question in the singular, never under a minute", () => {
    expect(describeQuickCheckLaunch({ ...done, questionCount: 1 }).title).toEqual([
      "One question.",
      "One minute.",
    ]);
  });

  it("counts where its questions come from", () => {
    expect(describeQuickCheckLaunch(done).stats).toEqual([
      { key: "sermon", value: "6", label: "From the sermon" },
      { key: "scripture", value: "4", label: "From Scripture" },
    ]);
  });

  it("leaves out a source no question comes from", () => {
    const sermonOnly = { ...breakdown, sermon: 10, scripture: 0, scriptureReferences: [] };
    expect(
      describeQuickCheckLaunch({ ...done, breakdown: sermonOnly }).stats.map(({ key }) => key),
    ).toEqual(["sermon"]);
  });

  it("lists its facts as labelled rows: passages, format, and that answers are explained", () => {
    expect(describeQuickCheckLaunch(done).facts).toEqual([
      { key: "passages", label: "Passages", value: "Genesis 16 · Psalm 139" },
      { key: "format", label: "Format", value: "Multiple choice · finish-the-verse" },
      { key: "answers", label: "Answers", value: "Right & wrong. Explanations for both." },
    ]);
  });

  it("leads with how far an attempt under way has got", () => {
    expect(describeQuickCheckLaunch({ ...done, answered: 4 }).facts[0]).toEqual({
      key: "progress",
      label: "Progress",
      value: "4 of 10 answered",
    });
  });

  it("leaves out progress before an attempt's begun", () => {
    const keys = describeQuickCheckLaunch({ ...done, answered: 0 }).facts.map(({ key }) => key);
    expect(keys).not.toContain("progress");
  });

  it("leaves out passages when its questions cite none", () => {
    const none = { ...breakdown, scriptureReferences: [] };
    const keys = describeQuickCheckLaunch({ ...done, breakdown: none }).facts.map(({ key }) => key);
    expect(keys).not.toContain("passages");
  });

  it("gives the format in words alone, so its counts never compete with the large ones", () => {
    const plain = { ...breakdown, finishTheVerse: 0 };
    const format = describeQuickCheckLaunch({ ...done, breakdown: plain }).facts.find(
      ({ key }) => key === "format",
    );
    expect(format?.value).toBe("Multiple choice");
  });

  it("shows no counts, passages or format from a standing that doesn't say what it covers", () => {
    const launch = describeQuickCheckLaunch({ ...done, breakdown: null });
    expect([launch.stats, launch.facts.map(({ key }) => key)]).toEqual([[], ["answers"]]);
  });
});
