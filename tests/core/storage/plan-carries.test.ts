import { getAppDatabase } from "@/core/storage/database/app-database";
import { deletePlanCarry, getPlanCarry, keepPlanCarry } from "@/core/storage/plan-carries";
import { createFakeDatabase, type FakeDatabase } from "@tests/mocks/database";

jest.mock("@/core/storage/database/app-database", () => ({ getAppDatabase: jest.fn() }));

let db: FakeDatabase;

beforeEach(() => {
  db = createFakeDatabase();
  jest.mocked(getAppDatabase).mockResolvedValue(db);
});

describe("getPlanCarry", () => {
  it("reads what this reader said they'd carry from a plan", async () => {
    db.enqueueRows([{ picks: '["Rest without earning it"]' }]);

    await expect(getPlanCarry("user-1", "plan-1")).resolves.toEqual(["Rest without earning it"]);
    expect(db.statements.at(-1)).toEqual({
      sql: "SELECT picks FROM plan_carries WHERE user_id = ? AND plan_id = ?",
      params: ["user-1", "plan-1"],
    });
  });

  it("reads nothing kept as none", async () => {
    db.enqueueRows([]);

    await expect(getPlanCarry("user-1", "plan-1")).resolves.toBeNull();
  });

  it("reads picks it can't make sense of as none", async () => {
    db.enqueueRows([{ picks: "not json" }]);

    await expect(getPlanCarry("user-1", "plan-1")).resolves.toBeNull();
  });

  it("reads picks of the wrong shape as none", async () => {
    db.enqueueRows([{ picks: "[1, 2]" }]);

    await expect(getPlanCarry("user-1", "plan-1")).resolves.toBeNull();
  });
});

describe("keepPlanCarry", () => {
  it("keeps what the reader picked, the latest replacing the last", async () => {
    await keepPlanCarry(
      "user-1",
      "plan-1",
      ["Bring it to Jesus first"],
      "2026-12-04T12:00:00.000Z",
    );

    expect(db.statements.at(-1)).toEqual({
      sql: "INSERT OR REPLACE INTO plan_carries (user_id, plan_id, picks, kept_at) VALUES (?, ?, ?, ?)",
      params: ["user-1", "plan-1", '["Bring it to Jesus first"]', "2026-12-04T12:00:00.000Z"],
    });
  });
});

describe("keepPlanCarry, given more than the film offers", () => {
  it("keeps nothing", async () => {
    const tooMany = ["a", "b", "c", "d", "e", "f"];

    await expect(keepPlanCarry("user-1", "plan-1", tooMany, "now")).rejects.toThrow();
    expect(db.statements.some(({ sql }) => sql.includes("plan_carries"))).toBe(false);
  });
});

describe("deletePlanCarry", () => {
  it("forgets what the reader picked for a plan", async () => {
    await deletePlanCarry("user-1", "plan-1");

    expect(db.statements.at(-1)).toEqual({
      sql: "DELETE FROM plan_carries WHERE user_id = ? AND plan_id = ?",
      params: ["user-1", "plan-1"],
    });
  });
});
