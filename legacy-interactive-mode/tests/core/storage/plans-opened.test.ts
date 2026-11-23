import { getAppDatabase } from "@/core/storage/database/app-database";
import { hasOpenedPlan } from "@/core/storage/plans-opened";
import { createFakeDatabase, type FakeDatabase } from "@tests/mocks/database";

jest.mock("@/core/storage/database/app-database", () => ({ getAppDatabase: jest.fn() }));

let db: FakeDatabase;

beforeEach(() => {
  db = createFakeDatabase();
  jest.mocked(getAppDatabase).mockResolvedValue(db);
});

describe("hasOpenedPlan", () => {
  it("is true once this reader has opened the plan on this phone", async () => {
    db.enqueueRows([{ opened: 1 }]);

    await expect(hasOpenedPlan("user-1", "plan-1")).resolves.toBe(true);
    expect(db.statements.at(-1)).toEqual({
      sql: "SELECT 1 AS opened FROM plans_opened WHERE user_id = ? AND plan_id = ?",
      params: ["user-1", "plan-1"],
    });
  });

  it("is false for a plan never opened here", async () => {
    db.enqueueRows([]);

    await expect(hasOpenedPlan("user-1", "plan-1")).resolves.toBe(false);
  });
});
