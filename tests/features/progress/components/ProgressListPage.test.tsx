import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { fireEvent, render, screen } from "@tests/helpers/render";
import type * as PinStage from "@/utils/layout/getPinStage";

import { ProgressListPage } from "@/features/progress/components/ProgressListPage";
import { SFProBody } from "@/ui/typography/SFProBody";

/** How far the page has been scrolled, as the held headings read it. */
let mockScrolled = 0;

// The stage as the page stands, read off the scroll on each render (the UI thread's reaction,
// run as React renders — the hook's own test covers its telling).
jest.mock("@/hooks/use-pin-stage", () => {
  const { getPinStage } = jest.requireActual<typeof PinStage>("@/utils/layout/getPinStage");
  return {
    usePinStage: (
      _scrolled: unknown,
      range: { pinAt: number; joinAts: readonly number[] } | null,
    ) => (range ? getPinStage(mockScrolled, range) : 0),
  };
});

const HIDDEN = { includeHiddenElements: true };
const at = (y: number, height: number) => ({
  nativeEvent: { layout: { x: 0, y, width: 360, height } },
});

/** A section as the screens draw theirs: it and its heading report where they're laid out. */
function sectionOf(id: string) {
  return {
    id,
    heading: <SFProBody>{`Held ${id}`}</SFProBody>,
    render: (pin: {
      onLayout: (event: LayoutChangeEvent) => void;
      onHeadLayout: (event: LayoutChangeEvent) => void;
    }) => (
      <View testID={`section-${id}`} onLayout={pin.onLayout}>
        <View testID={`section-${id}-head`} onLayout={pin.onHeadLayout}>
          <SFProBody>{`Heading ${id}`}</SFProBody>
        </View>
      </View>
    ),
  };
}

function Page() {
  // A way to draw the page again, as a scroll would while the heading's held.
  const [, setTick] = useState(0);
  return (
    <>
      <ProgressListPage
        testID="list"
        title="A list"
        onBack={jest.fn()}
        hero={<SFProBody testID="hero">The picture</SFProBody>}
        sections={[sectionOf("a"), sectionOf("b")]}
      />
      <View testID="redraw" onLayout={() => setTick((tick) => tick + 1)} />
    </>
  );
}

/**
 * The page laid out as a phone lays it out: the picture, then section a, then
 * b, each 400 tall — each reported by what sits right in the page's sections.
 */
async function layOut() {
  await render(<Page />);
  const sections = screen.getByTestId("list-sections");
  await fireEvent(sections, "layout", at(0, 1100));
  const [, first, second] = sections.children as unknown as Parameters<typeof fireEvent>[0][];
  if (!first || !second) throw new Error("the page should lay out its two sections");
  await fireEvent(first, "layout", at(224, 400));
  await fireEvent(screen.getByTestId("section-a-head"), "layout", at(13, 32));
  await fireEvent(second, "layout", at(648, 400));
  await fireEvent(screen.getByTestId("section-b-head"), "layout", at(13, 32));
}

/** Scrolled `y` down, the page drawn again. */
async function scrollTo(y: number) {
  mockScrolled = y;
  await fireEvent(screen.getByTestId("redraw"), "layout", at(0, 0));
}

describe("ProgressListPage", () => {
  it("holds no heading while the page is at its top", async () => {
    await layOut();
    await scrollTo(0);

    expect(screen.queryByText("Held a", HIDDEN)).toBeNull();
    expect(screen.queryByText("Held b", HIDDEN)).toBeNull();
  });

  it("holds a section's heading once it's scrolled up to the top", async () => {
    await layOut();
    await scrollTo(400);

    expect(screen.getByText("Held a", HIDDEN)).toBeOnTheScreen();
    expect(screen.queryByText("Held b", HIDDEN)).toBeNull();
  });

  it("holds the next section's heading as it arrives (the last pushed up and off)", async () => {
    await layOut();
    await scrollTo(800);

    expect(screen.getByText("Held b", HIDDEN)).toBeOnTheScreen();
  });
});
