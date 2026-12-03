import { openingPose } from "@/features/progress/logic/opening-pose";
import { motion } from "@/theme";

const { riseFrom } = motion.finishIntro;
// Its room's middle a little above the screen's; half the screen below that is the screen's foot.
const AT = { away: { x: 4, y: 60 }, below: 400, size: 200, large: 300 };

describe("openingPose, settling after", () => {
  it("starts at the screen's foot, small", () => {
    expect(openingPose({ ...AT, rise: 0, settle: 0, inPlace: false })).toEqual({
      x: 4,
      y: 460,
      scale: riseFrom,
    });
  });

  it("is in the screen's middle, as large as it gets, once it has risen", () => {
    expect(openingPose({ ...AT, rise: 1, settle: 0, inPlace: false })).toEqual({
      x: 4,
      y: 60,
      scale: 1,
    });
  });

  it("is in its place at its size once it has settled", () => {
    expect(openingPose({ ...AT, rise: 1, settle: 1, inPlace: false })).toEqual({
      x: 0,
      y: 0,
      scale: 200 / 300,
    });
  });
});

describe("openingPose, rising straight into its place", () => {
  const IN_PLACE = { ...AT, large: 200, settle: 1, inPlace: true };

  it("starts at the screen's foot, small, below its place", () => {
    expect(openingPose({ ...IN_PLACE, rise: 0 })).toEqual({ x: 0, y: 460, scale: riseFrom });
  });

  it("is in its place at its size the moment it has risen", () => {
    expect(openingPose({ ...IN_PLACE, rise: 1 })).toEqual({ x: 0, y: 0, scale: 1 });
  });
});
