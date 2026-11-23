import { getAppDatabase } from "@/core/storage/database/app-database";
import { getPlanModes, setPlanMode } from "@/core/storage/plan-modes";
import { createFakeDatabase, type FakeDatabase } from "@tests/mocks/database";

jest.mock("@/core/storage/database/app-database", () => ({ getAppDatabase: jest.fn() }));

let db: FakeDatabase;

beforeEach(() => {
  db = createFakeDatabase();
  jest.mocked(getAppDatabase).mockResolvedValue(db);
});

describe("getPlanModes", () => {
  it("reads the mode this reader picked for each plan", async () => {
    db.enqueueRows([
      { plan_id: "plan-1", mode: "reader" },
      { plan_id: "plan-2", mode: "interactive" },
    ]);

    await expect(getPlanModes("user-1")).resolves.toEqual({
      "plan-1": "reader",
      "plan-2": "interactive",
    });
    expect(db.statements.at(-1)).toEqual({
      sql: "SELECT plan_id, mode FROM plan_modes WHERE user_id = ?",
      params: ["user-1"],
    });
  });

  it("leaves out a row it doesn't recognise", async () => {
    db.enqueueRows([
      { plan_id: "plan-1", mode: "reader" },
      { plan_id: "plan-2", mode: "board" },
      {},
    ]);

    await expect(getPlanModes("user-1")).resolves.toEqual({ "plan-1": "reader" });
  });
});

describe("setPlanMode", () => {
  it("keeps the latest pick for the plan, replacing the last", async () => {
    await setPlanMode("user-1", "plan-1", "reader");

    const write = db.statements.at(-1);
    expect(write?.sql).toBe(
      "INSERT OR REPLACE INTO plan_modes (user_id, plan_id, mode, updated_at) VALUES (?, ?, ?, ?)",
    );
    expect(write?.params?.slice(0, 3)).toEqual(["user-1", "plan-1", "reader"]);
  });
});
