import { RISE } from "@/entities/rise/logic/rise-rules";
import { riseQuestions } from "@/entities/rise/logic/rise-day";
import { makeRiseRun, readRiseRun, runPace, spareMs } from "@/entities/rise/logic/rise-run";
import { riseRun } from "@tests/factories/rise";

const SIX_RIGHT_AT_ONE_SECOND = Array.from({ length: 6 }, () => ({ marked: 1, markedAt: 1000 }));

describe("spareMs", () => {
  it("counts each right answer's rest of its rise at today's pace", () => {
    // 4 × 4000 + 3500 + 3000
    expect(spareMs(riseRun(2, SIX_RIGHT_AT_ONE_SECOND))).toBe(22500);
  });

  it("keeps an old run's score: every rise five seconds, as it was played", () => {
    expect(spareMs(riseRun(1, SIX_RIGHT_AT_ONE_SECOND))).toBe(24000);
  });

  it("never banks less than nothing for an old run's late mark on the last pair", () => {
    const late = [...SIX_RIGHT_AT_ONE_SECOND.slice(0, 5), { marked: 1, markedAt: 4800 }];
    expect(spareMs(riseRun(1, late))).toBe(20000 + 200);
  });

  it("banks nothing for a pair that burst", () => {
    expect(spareMs(riseRun(2, [{ marked: -1 }, { marked: 0 }]))).toBe(0);
  });
});

describe("runPace", () => {
  it("is the old pace for a run of version 1", () => {
    expect(runPace(riseRun(1, []))).toBe(RISE.legacyPace);
  });

  it("is today's pace for a run of version 2", () => {
    expect(runPace(riseRun(2, []))).toBe(RISE.pace);
  });
});

describe("makeRiseRun", () => {
  it("keeps a new run as version 2", () => {
    expect(makeRiseRun(riseQuestions(1), []).version).toBe(2);
  });

  it("marks an unmarked pair at the end of its own rise", () => {
    const run = makeRiseRun(riseQuestions(1), []);
    expect(run.questions.map((question) => question.markedAt)).toEqual(RISE.pace);
  });
});

describe("readRiseRun", () => {
  it("still reads a run kept as version 1", () => {
    expect(readRiseRun(JSON.stringify(riseRun(1, SIX_RIGHT_AT_ONE_SECOND)))?.version).toBe(1);
  });
});
