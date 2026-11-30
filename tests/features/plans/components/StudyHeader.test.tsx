import { render, screen, fireEvent } from "@tests/helpers/render";

import { StudyHeader } from "@/features/plans/components/StudyHeader";

type Rendered = ReturnType<typeof screen.toJSON>;

/** Every testID in the rendered tree, in the order it's drawn. */
function testIDsInOrder(node: Rendered | Rendered[]): string[] {
  if (node === null) return [];
  if (Array.isArray(node)) return node.flatMap(testIDsInOrder);
  const own = typeof node.props.testID === "string" ? [node.props.testID] : [];
  return [
    ...own,
    ...(node.children ?? []).flatMap((child) =>
      typeof child === "string" ? [] : testIDsInOrder(child),
    ),
  ];
}

describe("StudyHeader", () => {
  it("calls onClose when the close button is pressed", async () => {
    const onClose = jest.fn();
    await render(
      <StudyHeader testID="a-study-header" onClose={onClose} onTextSize={() => undefined} />,
    );

    await fireEvent.press(screen.getByTestId("a-study-header-close-button"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onTextSize when the text-size button is pressed", async () => {
    const onTextSize = jest.fn();
    await render(
      <StudyHeader testID="a-study-header" onClose={() => undefined} onTextSize={onTextSize} />,
    );

    await fireEvent.press(screen.getByTestId("a-study-header-text-size-button"));

    expect(onTextSize).toHaveBeenCalledTimes(1);
  });

  it("shows a 4-segment step tracker at the given step", async () => {
    await render(
      <StudyHeader
        testID="a-study-header"
        step={1}
        onClose={() => undefined}
        onTextSize={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-study-header-progress-segment-0")).toBeVisible();
    expect(screen.getByTestId("a-study-header-progress-segment-3")).toBeVisible();
    expect(screen.queryByTestId("a-study-header-progress-segment-4")).toBeNull();
  });

  it("shows the Devotion/Scripture/Reflect/Pray labels beneath the tracker", async () => {
    await render(
      <StudyHeader
        testID="a-study-header"
        step={1}
        onClose={() => undefined}
        onTextSize={() => undefined}
      />,
    );

    expect(screen.getByText("Devotion")).toBeVisible();
    expect(screen.getByText("Scripture")).toBeVisible();
    expect(screen.getByText("Reflect")).toBeVisible();
    expect(screen.getByText("Pray")).toBeVisible();
  });

  it("colours the active step's label black and the rest grey", async () => {
    await render(
      <StudyHeader
        testID="a-study-header"
        step={1}
        onClose={() => undefined}
        onTextSize={() => undefined}
      />,
    );

    expect(screen.getByTestId("a-study-header-progress-label-1")).toHaveStyle({
      color: "#000000",
    });
    expect(screen.getByTestId("a-study-header-progress-label-0")).toHaveStyle({
      color: "#A1A1AA",
    });
    expect(screen.getByTestId("a-study-header-progress-label-3")).toHaveStyle({
      color: "#A1A1AA",
    });
  });

  it("hides the labels when step is omitted", async () => {
    await render(
      <StudyHeader
        testID="a-study-header"
        onClose={() => undefined}
        onTextSize={() => undefined}
      />,
    );

    expect(screen.queryByText("Devotion")).toBeNull();
  });

  it("puts the close button on the left and the text-size button on the right", async () => {
    await render(
      <StudyHeader
        testID="a-study-header"
        onClose={() => undefined}
        onTextSize={() => undefined}
      />,
    );

    const order = testIDsInOrder(screen.toJSON());

    expect(order.indexOf("a-study-header-close-button")).toBeGreaterThanOrEqual(0);
    expect(order.indexOf("a-study-header-close-button")).toBeLessThan(
      order.indexOf("a-study-header-text-size-button"),
    );
  });
});
