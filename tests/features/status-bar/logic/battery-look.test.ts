import { describeBattery } from "@/features/status-bar/logic/battery-look";

const power = (over: Partial<Parameters<typeof describeBattery>[0] & object> = {}) => ({
  level: 82,
  charging: false,
  full: false,
  lowPower: false,
  ...over,
});

describe("describeBattery", () => {
  it("shows nothing when the phone can't say how charged it is", () => {
    expect(describeBattery(null)).toBeNull();
  });

  it("draws its charge in ink, filled and unplugged", () => {
    expect(describeBattery(power())).toEqual({
      level: 82,
      tone: "ink",
      charging: false,
      spoken: "Battery 82 percent",
    });
  });

  it("turns red at 20% or less", () => {
    expect(describeBattery(power({ level: 20 }))?.tone).toBe("low");
    expect(describeBattery(power({ level: 21 }))?.tone).toBe("ink");
  });

  it("draws it the same in Low Power Mode", () => {
    const { spoken: _normal, ...normal } = describeBattery(power()) ?? {};
    const { spoken: _low, ...lowPower } = describeBattery(power({ lowPower: true })) ?? {};
    expect(lowPower).toEqual(normal);
  });

  it("stays red when low in Low Power Mode", () => {
    expect(describeBattery(power({ level: 9, lowPower: true }))?.tone).toBe("low");
  });

  it("is charging while it charges", () => {
    expect(describeBattery(power({ charging: true }))?.charging).toBe(true);
  });

  it("is charging while it's full on the charger", () => {
    expect(describeBattery(power({ level: 100, full: true }))?.charging).toBe(true);
  });

  it("says its state aloud", () => {
    expect(describeBattery(power({ charging: true, lowPower: true }))?.spoken).toBe(
      "Battery 82 percent, charging, Low Power Mode",
    );
    expect(describeBattery(power())?.spoken).toBe("Battery 82 percent");
  });
});
