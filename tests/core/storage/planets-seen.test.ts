import { getAppDatabase } from "@/core/storage/database/app-database";
import { getPlanetsSeen, markPlanetSeen } from "@/core/storage/planets-seen";
import { createFakeDatabase, type FakeDatabase } from "@tests/mocks/database";

jest.mock("@/core/storage/database/app-database", () => ({ getAppDatabase: jest.fn() }));

let db: FakeDatabase;

beforeEach(() => {
  db = createFakeDatabase();
  jest.mocked(getAppDatabase).mockResolvedValue(db);
});

describe("getPlanetsSeen", () => {
  it("reads how this reader last saw each plan's planet, by plan", async () => {
    db.enqueueRows([{ plan_id: "plan-1", snapshot: '{"done":0.5}' }]);

    await expect(getPlanetsSeen("user-1")).resolves.toEqual({ "plan-1": { done: 0.5 } });
    expect(db.statements.at(-1)).toEqual({
      sql: "SELECT plan_id, snapshot FROM planets_seen WHERE user_id = ?",
      params: ["user-1"],
    });
  });

  it("leaves out a row it can't read", async () => {
    db.enqueueRows([{ plan_id: "plan-1", snapshot: "not json" }, { nothing: true }]);

    await expect(getPlanetsSeen("user-1")).resolves.toEqual({});
  });
});

describe("markPlanetSeen", () => {
  it("records how this reader saw the plan's planet, the latest replacing the last", async () => {
    await markPlanetSeen("user-1", "plan-1", { done: 1 }, "2026-11-26T12:00:00.000Z");

    expect(db.statements.at(-1)).toEqual({
      sql: "INSERT OR REPLACE INTO planets_seen (user_id, plan_id, snapshot, seen_at) VALUES (?, ?, ?, ?)",
      params: ["user-1", "plan-1", '{"done":1}', "2026-11-26T12:00:00.000Z"],
    });
  });
});
