import { renderHook } from "@testing-library/react-native";
import { useFonts } from "expo-font";

import { useAppFonts } from "@/core/fonts/use-app-fonts";
import { FONT_ASSETS } from "@/theme/fonts";

jest.mock("expo-font", () => ({
  useFonts: jest.fn(),
}));

const mockUseFonts = jest.mocked(useFonts);

describe("useAppFonts", () => {
  it("loads every font this app declares", async () => {
    mockUseFonts.mockReturnValue([true, null]);

    await renderHook(() => {
      useAppFonts();
    });

    expect(mockUseFonts).toHaveBeenCalledWith(FONT_ASSETS);
  });

  it("reports loaded once expo-font resolves", async () => {
    mockUseFonts.mockReturnValue([true, null]);

    const { result } = await renderHook(() => useAppFonts());

    expect(result.current).toEqual({ loaded: true, error: null });
  });

  it("reports not loaded while expo-font is still working", async () => {
    mockUseFonts.mockReturnValue([false, null]);

    const { result } = await renderHook(() => useAppFonts());

    expect(result.current).toEqual({ loaded: false, error: null });
  });

  it("surfaces a load error without throwing", async () => {
    const error = new Error("font file missing");
    mockUseFonts.mockReturnValue([false, error]);

    const { result } = await renderHook(() => useAppFonts());

    expect(result.current).toEqual({ loaded: false, error });
  });
});
