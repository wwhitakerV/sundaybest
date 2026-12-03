import { fireEvent, render, screen } from "@tests/helpers/render";

import { ListSearchBar } from "@/ui/organisms/ListSearchBar";

async function renderBar(words = "") {
  const handlers = { onChange: jest.fn(), onLeave: jest.fn(), onClose: jest.fn() };
  await render(
    <ListSearchBar testID="things" label="Search your things" words={words} {...handlers} />,
  );
  return handlers;
}

describe("ListSearchBar", () => {
  it("rides the keyboard, its field holding what's typed", async () => {
    await renderBar("grace");

    expect(screen.getByTestId("things-search-bar")).toContainElement(
      screen.getByTestId("things-search"),
    );
    expect(screen.getByDisplayValue("grace")).toBeTruthy();
  });

  it("asks to search anything", async () => {
    await renderBar();

    expect(screen.getByPlaceholderText("Search anything")).toBeTruthy();
  });

  it("passes on what's typed", async () => {
    const { onChange } = await renderBar();

    await fireEvent.changeText(screen.getByLabelText("Search your things"), "hope");

    expect(onChange).toHaveBeenCalledWith("hope");
  });

  it("says when the keyboard's put away", async () => {
    const { onLeave } = await renderBar();

    await fireEvent(screen.getByLabelText("Search your things"), "blur");

    expect(onLeave).toHaveBeenCalled();
  });

  it("closes from its own X beside the field", async () => {
    const { onClose } = await renderBar("grace");

    await fireEvent.press(screen.getByTestId("things-search-close"));

    expect(onClose).toHaveBeenCalled();
  });

  it("carries no keyboard Done of its own: its close already puts the keyboard away", async () => {
    await renderBar();

    expect(screen.getByTestId("things-search").props.inputAccessoryViewID).toBeUndefined();
  });
});
