import type { SharedValue } from "react-native-reanimated";

import type { FilmScene } from "../../logic/film";
import { EndCard } from "./EndCard";
import { OpeningScene } from "./OpeningScene";
import { StoryScene } from "./StoryScene";

type Props = {
  /** Leaves the film, from its end card. */
  onDone: () => void;
  scene: FilmScene;
  /** When it starts, on the film's clock (ms). */
  start: number;
  time: SharedValue<number>;
  instant: boolean;
  /** How far below the top of the scene's room the film's planet's room ends: the opening's and end card's words go under it. */
  planetFoot: number;
};

/** One scene of the film, as its kind is drawn: the opening, a told scene, or the end card. */
export function SceneView({ scene, start, time, instant, planetFoot, onDone }: Props) {
  if (scene.kind === "opening") {
    return <OpeningScene caption={scene.caption ?? ""} time={time} instant={instant} />;
  }
  if (scene.kind === "end" && scene.end) {
    return (
      <EndCard
        end={scene.end}
        start={start}
        time={time}
        instant={instant}
        planetFoot={planetFoot}
        onDone={onDone}
      />
    );
  }
  return <StoryScene scene={scene} start={start} time={time} instant={instant} />;
}
