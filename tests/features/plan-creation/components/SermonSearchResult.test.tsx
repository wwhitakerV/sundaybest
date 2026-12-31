import { render, screen } from "@tests/helpers/render";
import { aSermon } from "@tests/factories/api";

import { SermonSearchResult } from "@/features/plan-creation/components/SermonSearchResult";
import { toSermonPreview } from "@/features/plan-creation/data/search-sermons";
import { lightTheme } from "@/theme/tokens";

const SERMON = aSermon({
  title: "Grace that saves",
  church: "Grace Church",
  durationSeconds: 2_538,
});

const renderResult = (query: string, last = false) =>
  render(
    <SermonSearchResult
      testID="result"
      query={query}
      last={last}
      result={{ id: "s-1", url: "https://example.com/s-1", sermon: toSermonPreview(SERMON) }}
      onOpen={jest.fn()}
      hidden={false}
    />,
  );

describe("SermonSearchResult", () => {
  it("sits straight on the page: no card, its church and length over its title", async () => {
    await renderResult("grace");

    const row = screen.getByTestId("result");
    expect(row).not.toHaveStyle({ backgroundColor: lightTheme.colors.surface });
    expect(row).not.toHaveStyle({ borderWidth: 1 });
    expect(screen.getByTestId("result-folio")).toHaveTextContent("GRACE CHURCH · 42 MIN");
    expect(screen.getByTestId("result-title")).toHaveTextContent("Grace that saves");
  });

  it("keeps the words searched in ink, the rest of the title grey", async () => {
    await renderResult("grace");

    expect(screen.getByTestId("result-title")).toHaveStyle({
      color: lightTheme.colors.textSupporting,
    });
    expect(screen.getByText("Grace")).toHaveStyle({ color: lightTheme.colors.text });
  });

  it("leaves a title without them whole, in ink", async () => {
    await renderResult("keller");

    expect(screen.getByTestId("result-title")).toHaveStyle({ color: lightTheme.colors.text });
  });

  it("is ruled off from the next, but not after the last", async () => {
    await renderResult("grace");
    expect(screen.getByTestId("result-rule")).toBeOnTheScreen();

    await renderResult("grace", true);
    expect(screen.queryByTestId("result-rule")).toBeNull();
  });
});
