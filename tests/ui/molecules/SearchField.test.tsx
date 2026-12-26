import { View } from "react-native";
import { fireEvent, render, screen } from "@tests/helpers/render";

import { lightTheme } from "@/theme/tokens";
import { SearchField } from "@/ui/molecules/SearchField";

const { colors } = lightTheme;

async function renderField(props: Partial<Parameters<typeof SearchField>[0]> = {}) {
  const onChange = jest.fn();
  await render(
    <SearchField
      testID="search"
      value=""
      onChange={onChange}
      placeholder="Search your plans"
      accessibilityLabel="Search your plans"
      {...props}
    />,
  );
  return { onChange };
}

describe("SearchField", () => {
  it("is the shared field frame, its placeholder in the supporting grey", async () => {
    await renderField();

    expect(screen.getByTestId("search-field")).toHaveStyle({ minHeight: 52 });
    expect(screen.getByTestId("search").props.placeholderTextColor).toBe(colors.textSupporting);
  });

  it("offers its clear only once something's typed", async () => {
    await renderField();
    expect(screen.queryByTestId("search-clear")).toBeNull();
  });

  it("clears by emptying the field", async () => {
    const { onChange } = await renderField({ value: "hope" });

    await fireEvent.press(screen.getByTestId("search-clear"));

    expect(onChange).toHaveBeenCalledWith("");
  });

  it("holds the caller's button at its end while it's empty (New Plan's Paste)", async () => {
    await renderField({ emptyEnd: <View testID="paste" /> });

    expect(screen.getByTestId("paste")).toBeOnTheScreen();
  });

  it("swaps that button for its clear once something's typed", async () => {
    await renderField({ value: "grace", emptyEnd: <View testID="paste" /> });

    expect(screen.queryByTestId("paste")).toBeNull();
    expect(screen.getByTestId("search-clear")).toBeVisible();
  });

  it("turns its edge amber when what's in it can't be used", async () => {
    await renderField({ value: "https://vimeo.com/1", invalid: true });

    expect(screen.getByTestId("search-field")).toHaveStyle({ borderColor: colors.incorrect });
  });
});
