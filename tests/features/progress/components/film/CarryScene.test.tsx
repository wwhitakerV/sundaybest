import { useSharedValue } from "react-native-reanimated";
import { fireEvent, render, screen } from "@tests/helpers/render";

import { CarryScene } from "@/features/progress/components/film/CarryScene";
import type { FilmScene } from "@/features/progress/logic/film";

const SCENE: FilmScene = {
  key: "carry",
  field: "white",
  kind: "carry",
  lines: [{ key: "question", text: "What will you take with you?", kind: "filmStory" }],
  carry: { options: ["Notice it", "Name it", "Bring it to God"], picked: ["Name it"] },
};

const onPick = jest.fn();
const onKeep = jest.fn();
const onAnswered = jest.fn();

function Question() {
  const time = useSharedValue(0);
  return (
    <CarryScene
      scene={SCENE}
      start={0}
      time={time}
      instant
      onPick={onPick}
      onKeep={onKeep}
      onAnswered={onAnswered}
    />
  );
}

beforeEach(() => jest.clearAllMocks());

describe("CarryScene", () => {
  it("offers each thing to carry, with what was picked before already picked", async () => {
    await render(<Question />);

    expect(screen.getByTestId("film-carry-0")).not.toBeChecked();
    expect(screen.getByTestId("film-carry-1")).toBeChecked();
  });

  it("picks an option when it's tapped, with a selection haptic", async () => {
    await render(<Question />);

    await fireEvent.press(screen.getByTestId("film-carry-2"));

    expect(screen.getByTestId("film-carry-2")).toBeChecked();
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it("lets a pick go when it's tapped again", async () => {
    await render(<Question />);

    await fireEvent.press(screen.getByTestId("film-carry-1"));

    expect(screen.getByTestId("film-carry-1")).not.toBeChecked();
  });

  it("keeps the picks and goes on when they're kept", async () => {
    await render(<Question />);

    await fireEvent.press(screen.getByTestId("film-carry-0"));
    await fireEvent.press(screen.getByTestId("film-carry-keep"));

    expect(onKeep).toHaveBeenCalledWith(["Notice it", "Name it"]);
    expect(onAnswered).toHaveBeenCalledTimes(1);
  });

  it("waits while nothing's picked", async () => {
    await render(<Question />);

    await fireEvent.press(screen.getByTestId("film-carry-1"));
    await fireEvent.press(screen.getByTestId("film-carry-keep"));

    expect(onKeep).not.toHaveBeenCalled();
    expect(onAnswered).not.toHaveBeenCalled();
  });

  it("goes on without keeping anything when it's not now", async () => {
    await render(<Question />);

    await fireEvent.press(screen.getByTestId("film-carry-skip"));

    expect(onKeep).not.toHaveBeenCalled();
    expect(onAnswered).toHaveBeenCalledTimes(1);
  });
});
