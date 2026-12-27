// Cut from tests/features/home/screens/HomeScreen.test.tsx when the dev menu was archived
// (2026-12-26). It used that file's helpers (renderHome) and its mock of the dev menu.

describe("HomeScreen's state preview (development builds)", () => {
  /** Picks a Home state from the developer menu, as a shake of the phone does. */
  async function pick(name: string) {
    const item = jest
      .mocked(addDevMenuItem)
      .mock.calls.find(([title]) => title === `Home: ${name}`);
    await act(() => item?.[1]());
  }

  afterEach(async () => {
    await pick("Real data");
  });

  it("offers each of Home's states in the developer menu", async () => {
    await renderHome();

    const titles = jest.mocked(addDevMenuItem).mock.calls.map(([title]) => title);
    expect(titles).toEqual(expect.arrayContaining(["Home: Real data", "Home: Loading"]));
  });

  it("shows Home loading when that's picked", async () => {
    await renderHome();

    await pick("Loading");

    expect(screen.getByTestId("home-content-pending")).toBeOnTheScreen();
  });

  it("shows Home's load error when that's picked", async () => {
    await renderHome();

    await pick("Couldn't load");

    expect(screen.getByTestId("home-load-error")).toBeOnTheScreen();
  });
});
