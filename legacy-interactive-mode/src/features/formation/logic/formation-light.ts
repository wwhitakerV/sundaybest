import { heightAt, type Light } from "./formation-shadow";

/**
 * vIdeal 2's lamp: one large soft light standing off the board's upper
 * right, in shares of the board's width (`z` its height over the page). Set
 * at a middle distance: fitted to the reference's shadows on a circle 2.5
 * board-widths round the board's middle, so at rest each object's light is
 * within about 13 degrees of the reference's (the heart's, which no one
 * light fits, about 22), while along the track the light turns some 23 degrees
 * from top to bottom and comes in lower the further an object is from it.
 * Its height puts it at the reference's elevation, on average, at the
 * stations.
 */
const LAMP = { x: 2.63, y: -0.65, z: 1.48 };

/**
 * The lamp's light on an object at (`x`, `y`) on the board (shares of its
 * width), floating at station `u`'s height: the way it falls from the lamp
 * to the object, and how high the lamp stands over it from there.
 */
export function lampLight(x: number, y: number, u: number): Light {
  "worklet";
  const across = x - LAMP.x;
  const down = y - LAMP.y;
  return {
    angle: (Math.atan2(down, across) * 180) / Math.PI,
    elevation: Math.atan2(LAMP.z - heightAt(u), Math.hypot(across, down)),
  };
}
