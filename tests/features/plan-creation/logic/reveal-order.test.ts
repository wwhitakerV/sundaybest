import { revealOrder } from "@/features/plan-creation/logic/reveal-order";

const ids = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, n) => ({ id: `${prefix}${String(n + 1)}` }));

describe("revealOrder", () => {
  it("fills the slots in view left to right, shelf by shelf, then the grid's first rows", () => {
    const order = revealOrder({
      forYou: ids("y", 5),
      popular: ids("p", 1),
      fresh: ids("n", 3),
      more: ids("m", 10),
    });

    expect(["y1", "y2", "p1", "n1", "n2", "m1", "m2", "m3"].map((id) => order.get(id))).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7,
    ]);
  });

  it("gives what's out of view no place: it's simply there when it's reached", () => {
    const order = revealOrder({ forYou: ids("y", 5), popular: [], fresh: [], more: ids("m", 10) });

    expect(order.get("y3")).toBeUndefined();
    expect(order.get("m7")).toBeUndefined();
  });
});
