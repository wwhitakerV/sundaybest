import { mistSmoke } from "@/features/progress/logic/mist-smoke";
import { motion } from "@/theme";

const { mist } = motion.film;
const SHOWN = { sinceTap: 0, filmTime: 0, leaving: 0, shown: 1 };
const at = (ms: number, over: Partial<typeof SHOWN> = {}) =>
  mistSmoke({ ...SHOWN, sinceTap: ms, filmTime: ms, ...over });

describe("mistSmoke", () => {
  it("is the mist exactly as it was at the tap", () => {
    expect(at(0)).toMatchObject({ stir: 0, blend: 0, loosen: 0 });
  });

  it("comes alive gently from the tap", () => {
    expect(at(mist.rampMs / 2).stir).toBeGreaterThan(0);
    expect(at(mist.rampMs / 2).stir).toBeLessThan(1);
    expect(at(mist.rampMs).stir).toBe(1);
  });

  it("keeps drifting through the film, on the film's clock once it's running", () => {
    expect(at(9000).seconds).toBeGreaterThan(at(3000).seconds);
    expect(mistSmoke({ ...SHOWN, sinceTap: 2200, filmTime: 6000 }).seconds).toBe(6);
  });

  it("loosens outward slowly, then holds", () => {
    expect(at(mist.loosenMs / 2).loosen).toBeGreaterThan(0);
    expect(at(mist.loosenMs / 2).loosen).toBeLessThan(mist.loosen);
    expect(at(mist.loosenMs * 3).loosen).toBe(mist.loosen);
  });

  it("lets go quickly at first, like a lid lifted off smoke, then slows", () => {
    expect(at(mist.loosenMs / 3).loosen).toBeGreaterThan(mist.loosen / 2);
  });

  it("settles back into the still mist as the film closes, never running backwards", () => {
    const open = at(5000);
    const closed = at(5000, { leaving: 1 });
    expect(closed.blend).toBe(0);
    expect(closed.seconds).toBe(open.seconds);
  });

  it("is the still mist while the planet's out of sight behind the story", () => {
    expect(at(5000, { shown: 0 }).blend).toBe(0);
  });
});
