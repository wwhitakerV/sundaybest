/**
 * Whether the film keeps scene `index` built, `scene` the one on screen and
 * `settled` the last whose colour has finished blooming: the one before the
 * settled scene and two after it, so a tap always lands on a scene already
 * made and nothing new is built while a colour's blooming — only once it's
 * settled. The scene on screen and the next are always built, however
 * quickly it's tapped on.
 */
export function sceneBuilt(index: number, scene: number, settled: number): boolean {
  const nearSettled = index >= settled - 1 && index <= settled + 2;
  const nearScene = index >= scene - 1 && index <= scene + 1;
  return nearSettled || nearScene;
}
