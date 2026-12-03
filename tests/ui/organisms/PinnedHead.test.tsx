import { fireEvent, render, screen } from "@tests/helpers/render";
import type * as PinStage from "@/utils/layout/getPinStage";
import type { SharedValue } from "react-native-reanimated";

import { PinnedHead } from "@/ui/organisms/PinnedHead";
import { SFProBody } from "@/ui/typography/SFProBody";

// The stage as the page stands, read straight off the scroll — the hook's own test covers its telling.
jest.mock("@/hooks/use-pin-stage", () => {
  const { getPinStage } = jest.requireActual<typeof PinStage>("@/utils/layout/getPinStage");
  return {
    usePinStage: (
      scrolled: SharedValue<number>,
      range: { pinAt: number; joinAts: readonly number[] } | null,
    ) => (range ? getPinStage(scrolled.get(), range) : 0),
  };
});

const scrolledTo = (y: number) => ({ value: y, get: () => y }) as unknown as SharedValue<number>;
/**
 * Outside a frame the bar's first line sits at the screen's top: held from
 * 1000, the score joining from 1076 (1100 − 16 − 8), the list's name from 1096.
 */
const ANCHORS = {
  headY: 1000,
  headHeight: 16,
  joins: [
    { y: 1100, height: 22 },
    { y: 1150, height: 16 },
  ],
  endY: 2000,
};
const HIDDEN = { includeHiddenElements: true };

async function renderAt(y: number, anchors: typeof ANCHORS | null = ANCHORS) {
  await render(
    <PinnedHead
      testID="pinned"
      scrolled={scrolledTo(y)}
      anchors={anchors}
      title="QUICK CHECK · 8 OF 10"
      joins={[
        <SFProBody key="score">8 correct · 2 missed</SFProBody>,
        <SFProBody key="list">YOUR ANSWERS</SFProBody>,
      ]}
    />,
  );
}

describe("PinnedHead", () => {
  it("shows nothing while the heading is below the bar", async () => {
    await renderAt(999);
    expect(screen.queryByTestId("pinned", HIDDEN)).toBeNull();
  });

  it("holds the heading once it reaches the bar", async () => {
    await renderAt(1000);
    expect(screen.getByText("QUICK CHECK · 8 OF 10", HIDDEN)).toBeOnTheScreen();
    expect(screen.queryByText("8 correct · 2 missed", HIDDEN)).toBeNull();
  });

  it("holds the first line under it once that reaches the bar, the next still on the page", async () => {
    await renderAt(1076);
    expect(screen.getByText("8 correct · 2 missed", HIDDEN)).toBeOnTheScreen();
    expect(screen.queryByText("YOUR ANSWERS", HIDDEN)).toBeNull();
  });

  it("stacks the next line under that once it reaches the bar", async () => {
    await renderAt(1096);
    expect(screen.getByText("QUICK CHECK · 8 OF 10", HIDDEN)).toBeOnTheScreen();
    expect(screen.getByText("8 correct · 2 missed", HIDDEN)).toBeOnTheScreen();
    expect(screen.getByText("YOUR ANSWERS", HIDDEN)).toBeOnTheScreen();
  });

  it("shows nothing until its section's laid out", async () => {
    await renderAt(1200, null);
    expect(screen.queryByTestId("pinned", HIDDEN)).toBeNull();
  });

  it("is left out for VoiceOver, which reads the heading where it is", async () => {
    await renderAt(1200);
    expect(screen.queryByText("QUICK CHECK · 8 OF 10")).toBeNull();
  });

  it("holds a heading drawn as it is on the page, not only words", async () => {
    await render(
      <PinnedHead
        testID="pinned"
        scrolled={scrolledTo(1200)}
        anchors={ANCHORS}
        title={<SFProBody>Peace with God</SFProBody>}
        joins={[]}
      />,
    );
    expect(screen.getByText("Peace with God", HIDDEN)).toBeOnTheScreen();
  });

  it("names what the section belongs to over its heading, so the reader always knows", async () => {
    await render(
      <PinnedHead
        testID="pinned"
        scrolled={scrolledTo(1200)}
        anchors={ANCHORS}
        overline="Peace with God"
        title="DAY 3 · ROMANS 5:1–5"
        joins={[]}
      />,
    );
    expect(screen.getByText("Peace with God", HIDDEN)).toBeOnTheScreen();
    expect(screen.getByText("DAY 3 · ROMANS 5:1–5", HIDDEN)).toBeOnTheScreen();
  });

  it("pins its heading where its twin is, the plan's name over it allowed for", async () => {
    // The heading 1000 down; the name over it 22 tall and 8 above it: so it's held from 970.
    const props = {
      testID: "pinned",
      anchors: { ...ANCHORS, joins: [] },
      overline: "Peace with God",
      title: "DAY 3 · ROMANS 5:1–5",
      joins: [],
    };
    const view = await render(<PinnedHead {...props} scrolled={scrolledTo(975)} />);
    await fireEvent(screen.getByTestId("pinned-overline-measure", HIDDEN), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 22 } },
    });
    await view.rerender(<PinnedHead {...props} scrolled={scrolledTo(975)} />);

    expect(screen.getByText("DAY 3 · ROMANS 5:1–5", HIDDEN)).toBeOnTheScreen();
  });
});
