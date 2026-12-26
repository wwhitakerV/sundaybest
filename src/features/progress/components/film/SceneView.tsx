import type { SharedValue } from "react-native-reanimated";

import type { FilmScene } from "../../logic/film";
import { CarryScene } from "./CarryScene";
import { EndCard } from "./EndCard";
import { OpeningScene } from "./OpeningScene";
import { StoryScene } from "./StoryScene";

/** What the reader can do in the film: answer its question, and leave from its end card. */
export type SceneActions = {
  onPick: () => void;
  onKeep: (picks: readonly string[]) => void;
  onAnswered: () => void;
  onDone: () => void;
};

type Props = SceneActions & {
  scene: FilmScene;
  /** When it starts, on the film's clock (ms). */
  start: number;
  time: SharedValue<number>;
  instant: boolean;
  /** How far below the top of the scene's room the film's planet's room ends: the opening's and end card's words go under it. */
  planetFoot: number;
};

/** One scene of the film, as its kind is drawn: the opening, a told scene, the question, or the end card. */
export function SceneView({ scene, start, time, instant, planetFoot, ...actions }: Props) {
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
        onDone={actions.onDone}
      />
    );
  }
  if (scene.kind === "carry") {
    return (
      <CarryScene
        scene={scene}
        start={start}
        time={time}
        instant={instant}
        onPick={actions.onPick}
        onKeep={actions.onKeep}
        onAnswered={actions.onAnswered}
      />
    );
  }
  return <StoryScene scene={scene} start={start} time={time} instant={instant} />;
}
