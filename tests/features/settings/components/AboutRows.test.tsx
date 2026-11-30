import { render, screen } from "@tests/helpers/render";

import { AboutRows } from "@/features/settings/components/AboutRows";

describe("AboutRows", () => {
  it("has no outline when its rows are only read", async () => {
    await render(
      <AboutRows
        testID="rows"
        rows={[
          { key: "a", title: "No account", text: "There's nothing to sign in to." },
          { key: "b", text: "Your reflections stay on this iPhone." },
        ]}
      />,
    );

    expect(screen.getByTestId("rows")).toHaveStyle({ borderWidth: 0 });
  });

  it("keeps its outline when a row goes somewhere", async () => {
    await render(
      <AboutRows
        testID="rows"
        rows={[
          { key: "a", title: "What we keep" },
          { key: "b", title: "Your controls", onPress: jest.fn() },
        ]}
      />,
    );

    expect(screen.getByTestId("rows")).toHaveStyle({ borderWidth: 1 });
  });

  it("gives a row that goes somewhere a row's height: 64 at least, as every list row has", async () => {
    await render(
      <AboutRows testID="rows" rows={[{ key: "a", title: "Privacy", onPress: jest.fn() }]} />,
    );

    expect(screen.getByTestId("rows-a")).toHaveStyle({ minHeight: 64 });
  });
});
