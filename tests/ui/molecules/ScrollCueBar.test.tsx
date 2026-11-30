import { fireEvent, render, screen } from "@tests/helpers/render";
import * as Reanimated from "react-native-reanimated";
import type { SharedValue } from "react-native-reanimated";

import { CompactButton } from "@/ui/atoms/CompactButton";
import { SCROLL_CUE_GONE_AT, ScrollCueBar } from "@/ui/molecules/ScrollCueBar";

const scrolledTo = (y: number) => ({ value: y, get: () => y }) as unknown as SharedValue<number>;

async function show(y: number, onCue = jest.fn(), bobbing = true) {
  await render(
    <ScrollCueBar
      testID="cue"
      bobbing={bobbing}
      label="TODAY IN REVIEW"
      hint="Shows the day's details"
      onCue={onCue}
      scrolled={scrolledTo(y)}
      action={<CompactButton testID="done" label="Done" tone="dark" onPress={() => undefined} />}
    />,
  );
  return onCue;
}

describe("ScrollCueBar", () => {
  it("says what's below, beside the page's way on", async () => {
    await show(0);
    expect(screen.getByText("TODAY IN REVIEW")).toBeOnTheScreen();
    expect(screen.getByTestId("done")).toBeOnTheScreen();
  });

  it("takes the reader down to it when tapped", async () => {
    const onCue = await show(0);
    await fireEvent.press(screen.getByTestId("cue-cue"));
    expect(onCue).toHaveBeenCalledTimes(1);
  });

  it("is a button VoiceOver names, saying what it does", async () => {
    await show(0);
    expect(screen.getByRole("button", { name: "TODAY IN REVIEW" })).toHaveProp(
      "accessibilityHint",
      "Shows the day's details",
    );
  });

  it("is there while the page is at its top", async () => {
    await show(0);
    expect(screen.getByTestId("cue-cue")).toHaveStyle({ opacity: 1 });
  });

  it("is gone once the page has scrolled down", async () => {
    await show(SCROLL_CUE_GONE_AT);
    expect(screen.getByTestId("cue-cue")).toHaveStyle({ opacity: 0 });
  });

  it("keeps its chevron still until it's told to start", async () => {
    const repeat = jest.spyOn(Reanimated, "withRepeat");
    await show(0, jest.fn(), false);
    expect(repeat).not.toHaveBeenCalled();
    repeat.mockRestore();
  });

  it("drifts its chevron down and back once it's told to start", async () => {
    const repeat = jest.spyOn(Reanimated, "withRepeat");
    await show(0, jest.fn(), true);
    expect(repeat).toHaveBeenCalled();
    repeat.mockRestore();
  });

  it("never stops drifting its chevron once it has started", async () => {
    const repeat = jest.spyOn(Reanimated, "withRepeat");
    await show(0, jest.fn(), true);
    // -1: repeated without end.
    expect(repeat.mock.calls[0]?.[1]).toBe(-1);
    repeat.mockRestore();
  });
});
