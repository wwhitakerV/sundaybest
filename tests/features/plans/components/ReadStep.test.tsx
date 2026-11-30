import { render, screen } from "@tests/helpers/render";

import { ReadStep } from "@/features/plans/components/ReadStep";
import type { StudyReading } from "@/features/plans/types";

function reading(paragraphs: StudyReading["paragraphs"]): StudyReading {
  return { title: "When Your Soul Is Thirsty", paragraphs, sermonClip: null };
}

const HEADED = reading([
  { heading: "Hope Is Not Denial", content: "Real pain is named." },
  { heading: "Psalm 42:3-5", content: "In verse 5, David speaks to his own soul." },
]);

describe("ReadStep", () => {
  it("opens with the day's title, and no Devotion heading: the tracker says it's Devotion", async () => {
    await render(<ReadStep summary={null} reading={HEADED} passageReference="Psalm 42:3-5" />);

    expect(screen.getByText("When Your Soul Is Thirsty")).toBeVisible();
    expect(screen.queryByText("Devotion")).toBeNull();
    expect(screen.queryByTestId("study-read-summary")).toBeNull();
  });

  it("sets the day's summary under its title", async () => {
    await render(
      <ReadStep
        summary="Hope names the pain and still looks up."
        reading={HEADED}
        passageReference="Psalm 42:3-5"
      />,
    );

    expect(screen.getByTestId("study-read-summary")).toHaveTextContent(
      "Hope names the pain and still looks up.",
    );
  });

  it("sets each paragraph under its own heading", async () => {
    await render(<ReadStep summary={null} reading={HEADED} passageReference="Psalm 42:3-5" />);

    expect(screen.getByText("Hope Is Not Denial")).toBeVisible();
    expect(screen.getByText("Real pain is named.")).toBeVisible();
  });

  it("heads the passage's study Scripture study, from the paragraph headed by the passage", async () => {
    await render(<ReadStep summary={null} reading={HEADED} passageReference="Psalm 42:3-5" />);

    expect(screen.getByRole("header", { name: "Scripture study" })).toBeVisible();
    expect(screen.getByTestId("study-read-scripture-study")).toHaveTextContent(
      /Psalm 42:3-5.*In verse 5/,
    );
  });

  it("reads a plan written before headings as it always did: no headings, no Scripture study", async () => {
    await render(
      <ReadStep
        summary={null}
        reading={reading([{ heading: null, content: "Psalm 42 opens with longing." }])}
        passageReference="Psalm 42:1-2"
      />,
    );

    expect(screen.getByText("Psalm 42 opens with longing.")).toBeVisible();
    expect(screen.queryByRole("header", { name: "Scripture study" })).toBeNull();
    expect(screen.queryByTestId("study-read-paragraph-heading")).toBeNull();
  });
});
