import { sceneBuilt } from "@/features/progress/logic/film-window";

describe("sceneBuilt", () => {
  it("keeps two scenes built ahead of the one settled on screen, and the one before", () => {
    expect([0, 1, 2, 3, 4, 5].map((index) => sceneBuilt(index, 2, 2))).toEqual([
      false,
      true,
      true,
      true,
      true,
      false,
    ]);
  });

  it("builds nothing new while a tapped-to scene's colour is still blooming", () => {
    // Tapped on from 2 to 3; 2's still settled until 3's wash is done.
    const before = [0, 1, 2, 3, 4, 5].filter((index) => sceneBuilt(index, 2, 2));
    const during = [0, 1, 2, 3, 4, 5].filter((index) => sceneBuilt(index, 3, 2));
    expect(before).toEqual(expect.arrayContaining(during));
  });

  it("always has the scene on screen and the next built, however quickly it's tapped on", () => {
    expect(sceneBuilt(5, 5, 2)).toBe(true);
    expect(sceneBuilt(6, 5, 2)).toBe(true);
  });
});
