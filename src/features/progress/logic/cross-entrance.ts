/**
 * How far through its entrance the cross is: how far it has risen (`rise`, 0
 * below where it rests, 1 where it rests, past 1 as it carries a little past
 * and drifts back) and faded in (`fade`, 0–1, on its own, quicker clock).
 */
export type CrossEntrance = { rise: number; fade: number };

/** The cross risen and whole: where it stands once its entrance is over, or never played. */
export const CROSS_AT_REST: CrossEntrance = { rise: 1, fade: 1 };

export const CROSS_ENTRANCE = {
  /** How far below where it rests it starts, against its height. */
  from: 1 / 6,
};

/**
 * The cross at a point of its entrance, `height` tall: how far below where it
 * rests it stands (`lift`, points; less than 0 as it carries past), and how
 * much of it shows (`fade`, 0–1).
 */
export function crossPose(entrance: CrossEntrance, height: number): { lift: number; fade: number } {
  "worklet";
  return {
    lift: (1 - entrance.rise) * CROSS_ENTRANCE.from * height,
    fade: Math.min(1, Math.max(0, entrance.fade)),
  };
}
