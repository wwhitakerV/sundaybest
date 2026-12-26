import { useSharedValue } from "react-native-reanimated";
import { render, screen } from "@tests/helpers/render";

import { SceneSlot } from "@/features/progress/components/film/SceneSlot";
import type { FilmScene } from "@/features/progress/logic/film";

const SCENE: FilmScene = {
  key: "day-1",
  field: "redLight",
  kind: "story",
  lines: [{ key: "day-1", label: "DAY 1", text: "It started here.", kind: "filmStory" }],
};

const actions = { onPick: jest.fn(), onKeep: jest.fn(), onAnswered: jest.fn(), onDone: jest.fn() };

function Slot({
  now,
  start,
  active,
  closing = 0,
}: {
  now: number;
  start: number;
  active: boolean;
  closing?: number;
}) {
  const time = useSharedValue(now);
  const leaving = useSharedValue(closing);
  return (
    <SceneSlot
      scene={SCENE}
      index={1}
      start={start}
      time={time}
      instant
      active={active}
      top={0}
      planetFoot={0}
      origin={{ x: 195, y: 300 }}
      leaving={leaving}
      {...actions}
    />
  );
}

describe("SceneSlot", () => {
  it("stays out of sight before its time, even with nothing animating", async () => {
    await render(<Slot now={0} start={1000} active={false} />);

    expect(screen.getByTestId("film-slot-day-1")).toHaveStyle({ opacity: 0 });
  });

  it("leaves only the scene on screen as the film closes, the one behind it gone at once", async () => {
    await render(<Slot now={2000} start={1000} active={false} closing={0.1} />);

    expect(screen.getByTestId("film-slot-day-1")).toHaveStyle({ opacity: 0 });
  });

  it("is there once its time comes", async () => {
    await render(<Slot now={1000} start={1000} active />);

    expect(screen.getByTestId("film-slot-day-1")).toHaveStyle({ opacity: 1 });
  });

  it("lets taps through to the scene on screen while it isn't the one", async () => {
    await render(<Slot now={0} start={1000} active={false} />);

    expect(screen.getByTestId("film-slot-day-1")).toHaveProp("pointerEvents", "none");
  });
});
