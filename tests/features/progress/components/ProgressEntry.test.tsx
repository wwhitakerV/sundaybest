import { fireEvent, render, screen } from "@tests/helpers/render";

import { ProgressEntry } from "@/features/progress/components/ProgressEntry";
import { SFProBody } from "@/ui/typography/SFProBody";

describe("ProgressEntry", () => {
  it("reads its label, then its main line, then its body, then its meta", async () => {
    await render(
      <ProgressEntry
        testID="entry"
        label="DAY 3 · ROMANS 5:1–5"
        main="Where did you see grace this week?"
        body={<SFProBody>{"In my sister's patience."}</SFProBody>}
        meta="+ 2 notes"
        onOpen={jest.fn()}
      />,
    );

    expect(screen.getByTestId("entry")).toHaveTextContent(
      "DAY 3 · ROMANS 5:1–5Where did you see grace this week?In my sister's patience.+ 2 notes",
    );
  });

  it("opens from a tap anywhere on it", async () => {
    const onOpen = jest.fn();
    await render(<ProgressEntry testID="entry" label="DAY 1" main="Romans" onOpen={onOpen} />);

    await fireEvent.press(screen.getByTestId("entry"));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("is only read, never pressed, when it has nowhere to go", async () => {
    await render(<ProgressEntry testID="entry" label="DAY 4 · OPENS FRIDAY" main="Romans" />);

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("can go without a label, a short fact at the right of its main line", async () => {
    await render(
      <ProgressEntry testID="entry" main="Romans" aside="4 passages" onOpen={jest.fn()} />,
    );

    expect(screen.getByTestId("entry")).toHaveTextContent("Romans4 passages");
    expect(screen.getByTestId("entry-aside")).toHaveTextContent("4 passages");
  });
});
