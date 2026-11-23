import { riseKeyArt } from "@/entities/rise/logic/rise-key-art";
import { riseStage } from "@/entities/rise/logic/rise-setup";

describe("riseStage with sky room", () => {
  it("is the same board under extra sky: the line moved down by it, the balloons the same size", () => {
    const plain = riseStage(343, 268);
    const roomy = riseStage(343, 268 + 28, 28);
    expect(roomy.lineY).toBe(plain.lineY + 28);
    expect(roomy.balloonW).toBe(plain.balloonW);
    expect(roomy.height - roomy.lineY).toBe(plain.height - plain.lineY);
  });

  it("is the plain board with none", () => {
    expect(riseStage(343, 268, 0)).toEqual(riseStage(343, 268));
  });
});

describe("riseKeyArt with sky room", () => {
  it("draws its board under the extra sky, the run itself unmoved below the line", () => {
    const plain = riseKeyArt(343, 268);
    const roomy = riseKeyArt(343, 296, 28);
    expect(roomy.game.stage.lineY).toBe(plain.game.stage.lineY + 28);
    expect(roomy.finger.y).toBeCloseTo(plain.finger.y + 28, 0);
  });
});

describe("the sky room's ceiling", () => {
  it("keeps the saved down under the question in the extra sky, so the picture's top stays open", () => {
    const art = riseKeyArt(343, 268 + 72, 72);
    const { balloonH } = art.game.stage;
    const saved = art.game.balloons.filter((b) => b.mode === 3);
    expect(saved.length).toBeGreaterThan(0);
    for (const b of saved) expect(b.y - (balloonH / 2) * b.scale).toBeGreaterThanOrEqual(60);
  });
});
