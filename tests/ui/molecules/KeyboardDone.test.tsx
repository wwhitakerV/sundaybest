import { Keyboard } from "react-native";
import { Mail } from "lucide-react-native";
import { fireEvent, render, screen } from "@tests/helpers/render";

import { InputField } from "@/ui/molecules/InputField";
import { SearchField } from "@/ui/molecules/SearchField";
import { TextBox } from "@/ui/molecules/TextBox";

/** The Done drawn for a field's keyboard, found by the id its field's keyboard looks for. */
function doneFor(fieldId: string) {
  const id = screen.getByTestId(fieldId).props.inputAccessoryViewID as string | undefined;
  return { id, done: id === undefined ? null : screen.queryByTestId(`${id}-done`) };
}

describe("a field's keyboard Done", () => {
  it("travels with each field, so every field's keyboard can be put away", async () => {
    await render(
      <>
        <InputField
          testID="email"
          icon={Mail}
          value=""
          onChangeText={jest.fn()}
          placeholder="Email"
          accessibilityLabel="Email"
        />
        <TextBox
          testID="message"
          value=""
          onChangeText={jest.fn()}
          placeholder="Message"
          accessibilityLabel="Message"
          minHeight={120}
        />
      </>,
    );

    const email = doneFor("email");
    const message = doneFor("message");
    expect(email.done).toBeOnTheScreen();
    expect(message.done).toBeOnTheScreen();
    expect(email.id).not.toBe(message.id);
  });

  it("puts the keyboard away", async () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss").mockImplementation(() => undefined);
    await render(
      <SearchField
        testID="search"
        value=""
        onChange={jest.fn()}
        placeholder="Search"
        accessibilityLabel="Search"
      />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Done" }));
    expect(dismiss).toHaveBeenCalledTimes(1);
    dismiss.mockRestore();
  });

  it("is left off where the field's own bar on the keys closes it", async () => {
    await render(
      <SearchField
        testID="search"
        value=""
        onChange={jest.fn()}
        placeholder="Search"
        accessibilityLabel="Search"
        done={false}
      />,
    );

    expect(screen.getByTestId("search").props.inputAccessoryViewID).toBeUndefined();
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
  });
});
