import {
  boardLanding,
  boardOutline,
  boardStations,
  facultyAt,
} from "@/features/plans/logic/board-days";
import { aPlan } from "@tests/factories/api-plans";

describe("boardStations", () => {
  it("stacks every day: its own station, then its six faculties in the board's order", () => {
    const stations = boardStations(aPlan({ interactive: true, lengthDays: 2 }));
    expect(stations.map((station) => station.label)).toEqual([
      "Day 1",
      "See",
      "Hear",
      "Understand",
      "Do",
      "Speak",
      "Examine",
      "Day 2",
      "See",
      "Hear",
      "Understand",
      "Do",
      "Speak",
      "Examine",
    ]);
  });

  it("carries each faculty's object and question; a day's own station carries none", () => {
    const [day, see, examine] = boardStations(aPlan({ interactive: true, lengthDays: 1 })).filter(
      (_, i) => i === 0 || i === 1 || i === 6,
    );
    expect(day).toMatchObject({ object: -1, title: "Day 1 reading" });
    expect(see).toMatchObject({ object: 0, title: "Day 1: what does see ask?" });
    expect(examine).toMatchObject({ object: 5 });
  });

  it("locks a day that isn't open yet, saying when it opens", () => {
    const stations = boardStations(aPlan({ interactive: true, lengthDays: 3, completedDays: 1 }));
    const third = stations.slice(14);
    expect(third.every((station) => station.locked)).toBe(true);
    expect(third[0]!.body).toBe("Opens Oct 3");
    expect(stations[7]!.locked).toBe(false);
  });

  it("gives every station a key of its own", () => {
    const stations = boardStations(aPlan({ interactive: true, lengthDays: 3 }));
    expect(new Set(stations.map((station) => station.key)).size).toBe(stations.length);
  });
});

describe("boardLanding", () => {
  it("opens on the first faculty of the day the plan is on", () => {
    const plan = aPlan({ interactive: true, lengthDays: 3, completedDays: 1 });
    expect(boardLanding(plan, boardStations(plan))).toBe(8);
  });

  it("opens a plan not started on its first faculty", () => {
    const plan = aPlan({ interactive: true, status: "ready", lengthDays: 3 });
    expect(boardLanding(plan, boardStations(plan))).toBe(1);
  });

  it("opens a finished plan at its top", () => {
    const plan = aPlan({ interactive: true, status: "completed", lengthDays: 2 });
    expect(boardLanding(plan, boardStations(plan))).toBe(0);
  });
});

describe("boardOutline", () => {
  it("groups the board by day, each faculty keeping its station on the track", () => {
    const outline = boardOutline(boardStations(aPlan({ interactive: true, lengthDays: 2 })));
    expect(outline.map(({ day }) => day.label)).toEqual(["Day 1", "Day 2"]);
    expect(outline[1]!.faculties.map(({ at }) => at)).toEqual([8, 9, 10, 11, 12, 13]);
    expect(outline[1]!.faculties[0]!.station.label).toBe("See");
  });
});

describe("the stage board's words", () => {
  const plan = aPlan({ interactive: true, lengthDays: 2, completedDays: 0, status: "active" });
  const stations = boardStations(plan);

  it("names each faculty's stage and where it sits in its day", () => {
    expect(stations[1]).toMatchObject({ stage: "01 — See", count: "1 of 6", next: "Next — Hear" });
    expect(stations[6]).toMatchObject({
      stage: "06 — Examine",
      count: "6 of 6",
      next: "Next — Day 2",
    });
  });

  it("heads every station with its day, its number of the plan's, its title and focus", () => {
    expect(stations[8]).toMatchObject({
      dayNumber: 2,
      dayLabel: "Day 02 / 02",
      dayTitle: "Day 2 reading",
      focus: "Day 2 focus.",
    });
  });

  it("says a day's own station leads into its first faculty, and the last ends the plan", () => {
    expect(stations[0]).toMatchObject({ stage: null, count: null, next: "Next — See" });
    expect(stations.at(-1)!.next).toBeNull();
  });

  it("marks the faculties finished", () => {
    const under = aPlan({
      interactive: true,
      lengthDays: 1,
      status: "active",
      completedDays: 0,
      currentDayFinished: ["see"],
    });
    expect(boardStations(under).map((station) => station.finished)).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
      false,
    ]);
  });
});

describe("boardLanding, as faculties are finished", () => {
  it("opens on the first faculty of the day not finished", () => {
    const plan = aPlan({
      interactive: true,
      lengthDays: 2,
      completedDays: 0,
      status: "active",
      currentDayFinished: ["see", "hear"],
    });
    expect(boardLanding(plan, boardStations(plan))).toBe(3);
  });

  it("opens on Examine once all six of the day are finished", () => {
    const all = ["see", "hear", "understand", "do", "speak", "examine"] as const;
    const plan = aPlan({
      interactive: true,
      lengthDays: 2,
      completedDays: 0,
      status: "active",
      currentDayFinished: all,
    });
    expect(boardLanding(plan, boardStations(plan))).toBe(6);
  });
});

describe("facultyAt", () => {
  const plan = aPlan({
    interactive: true,
    lengthDays: 2,
    completedDays: 0,
    status: "active",
    currentDayFinished: ["hear"],
  });
  const stations = boardStations(plan);

  it("finds a station's faculty: its question, its stage, and whether it's finished", () => {
    expect(facultyAt(plan, stations[2]!)).toMatchObject({
      name: "Hear",
      stage: "02 — Hear",
      object: 1,
      finished: true,
      entry: { faculty: "hear", question: "Day 1: what does hear ask?" },
    });
  });

  it("finds none for a day's own station", () => {
    expect(facultyAt(plan, stations[0]!)).toBeNull();
  });
});
