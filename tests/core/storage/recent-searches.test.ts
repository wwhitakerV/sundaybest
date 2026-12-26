import { getAppDatabase } from "@/core/storage/database/app-database";
import { getRecentSearches, keepRecentSearches } from "@/core/storage/recent-searches";
import { createFakeDatabase, type FakeDatabase } from "@tests/mocks/database";

jest.mock("@/core/storage/database/app-database", () => ({ getAppDatabase: jest.fn() }));

let db: FakeDatabase;

beforeEach(() => {
  db = createFakeDatabase();
  jest.mocked(getAppDatabase).mockResolvedValue(db);
});

describe("getRecentSearches", () => {
  it("reads this reader's recent sermon searches, newest first", async () => {
    db.enqueueRows([{ terms: '["tim keller","grace"]' }]);

    await expect(getRecentSearches("user-1")).resolves.toEqual(["tim keller", "grace"]);
    expect(db.statements.at(-1)).toEqual({
      sql: "SELECT terms FROM recent_sermon_searches WHERE user_id = ?",
      params: ["user-1"],
    });
  });

  it("reads none kept as none", async () => {
    db.enqueueRows([]);

    await expect(getRecentSearches("user-1")).resolves.toEqual([]);
  });

  it("reads what it can't make sense of as none", async () => {
    db.enqueueRows([{ terms: "not json" }]);

    await expect(getRecentSearches("user-1")).resolves.toEqual([]);
  });

  it("reads searches of the wrong shape as none", async () => {
    db.enqueueRows([{ terms: "[1, 2]" }]);

    await expect(getRecentSearches("user-1")).resolves.toEqual([]);
  });
});

describe("keepRecentSearches", () => {
  it("keeps the reader's recent searches on the phone, replacing the last", async () => {
    await keepRecentSearches("user-1", ["grace"], "2026-12-14T12:00:00.000Z");

    expect(db.statements.at(-1)).toEqual({
      sql: "INSERT OR REPLACE INTO recent_sermon_searches (user_id, terms, updated_at) VALUES (?, ?, ?)",
      params: ["user-1", '["grace"]', "2026-12-14T12:00:00.000Z"],
    });
  });

  it("keeps nothing past five", async () => {
    await expect(
      keepRecentSearches("user-1", ["a1", "b2", "c3", "d4", "e5", "f6"], "now"),
    ).rejects.toThrow();
    expect(db.statements.some(({ sql }) => sql.includes("recent_sermon_searches"))).toBe(false);
  });
});
